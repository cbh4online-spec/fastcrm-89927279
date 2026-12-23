// Verificações de segurança de extract-contact-from-messages. Sem Deno: testável no vitest.
//
// A função é chamada por um gatilho da base (pg_net) com a chave anon, que é pública. Por isso
// nada do corpo do pedido é de confiança: o texto, a conversa, a lead e o workspace são sempre
// lidos da base a partir do id da mensagem, e a mensagem tem de ser recebida (inbound) e da
// conversa e workspace indicados. Assim, quem conheça a chave anon só consegue repetir o
// processamento de uma mensagem real, que o gatilho já faria, e nunca escrever texto seu numa lead.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface TrustedMessage {
  messageId: string;
  conversationId: string;
  workspaceId: string;
  content: string;
  leadId: string;
}

export type TrustResult = { ok: true; message: TrustedMessage } | { ok: false; reason: string };

// deno-lint-ignore no-explicit-any
type Db = any;

export async function resolveTrustedMessage(db: Db, body: Record<string, unknown>): Promise<TrustResult> {
  const messageId = String(body.message_id ?? "");
  const conversationId = String(body.conversation_id ?? "");
  const workspaceId = String(body.workspace_id ?? "");
  if (!UUID.test(messageId) || !UUID.test(conversationId) || !UUID.test(workspaceId)) return { ok: false, reason: "missing fields" };

  const { data: msg } = await db
    .from("messages")
    .select("id, conversation_id, workspace_id, direction, content")
    .eq("id", messageId)
    .maybeSingle();
  if (!msg) return { ok: false, reason: "message not found" };
  if (msg.conversation_id !== conversationId || msg.workspace_id !== workspaceId) return { ok: false, reason: "message mismatch" };
  if (msg.direction !== "inbound") return { ok: false, reason: "not inbound" };
  const content = typeof msg.content === "string" ? msg.content : "";
  if (content.trim().length < 10) return { ok: false, reason: "no content" };

  const { data: conv } = await db
    .from("conversations")
    .select("id, workspace_id, lead_id")
    .eq("id", conversationId)
    .maybeSingle();
  if (!conv || conv.workspace_id !== workspaceId) return { ok: false, reason: "conversation mismatch" };
  if (!conv.lead_id) return { ok: false, reason: "no lead found" };

  return { ok: true, message: { messageId, conversationId, workspaceId, content, leadId: conv.lead_id } };
}
