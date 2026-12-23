// Chat do site (widget `public/widget.js` / `ChatWidget`) na Caixa de entrada.
//
// O widget guarda a conversa em widget_conversations/widget_messages. Cada mensagem do visitante
// e cada resposta automática ficam também em conversations/messages (canal `web_widget`), para a
// equipa ver e responder na Caixa de entrada. A resposta de uma pessoa volta ao visitante pelo
// gatilho `messages_web_widget_reply` (migração 20261218190000), que a copia para widget_messages
// e marca `human_takeover_at`: a partir daí a IA cala-se durante HUMAN_TAKEOVER_HOURS.
// Espelhar nunca pode estragar o chat do visitante: todas as falhas são só registadas.

import { normalizeIncomingMessage } from "./normalize-message.ts";

export const WEB_WIDGET_CHANNEL = "web_widget";
export const HUMAN_TAKEOVER_HOURS = 2;

// deno-lint-ignore no-explicit-any
type Client = any;

export type WidgetConversationRow = {
  id: string;
  workspace_id: string;
  widget_id: string;
  visitor_id: string;
  visitor_name?: string | null;
  visitor_email?: string | null;
  lead_id?: string | null;
  inbox_conversation_id?: string | null;
  human_takeover_at?: string | null;
};

export function widgetThreadId(widgetConversationId: string): string {
  return `widget_${widgetConversationId}`;
}

/** Uma pessoa da equipa respondeu há pouco: a IA não responde por cima. */
export function humanTakeoverActive(humanTakeoverAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!humanTakeoverAt) return false;
  const at = Date.parse(humanTakeoverAt);
  if (Number.isNaN(at)) return false;
  return now.getTime() - at < HUMAN_TAKEOVER_HOURS * 3_600_000;
}

export function visitorDisplayName(conv: Pick<WidgetConversationRow, "visitor_name" | "visitor_email">): string {
  const name = conv.visitor_name?.trim();
  if (name) return name.slice(0, 120);
  const email = conv.visitor_email?.trim();
  if (email) return email.slice(0, 120);
  return "Visitante do site";
}

/** Copia a mensagem do visitante para a Caixa de entrada e devolve o id da conversa da Caixa. */
export async function mirrorVisitorMessage(
  supabase: Client,
  conv: WidgetConversationRow,
  content: string,
  pageUrl?: string | null,
): Promise<string | null> {
  try {
    const name = visitorDisplayName(conv);
    const result = await normalizeIncomingMessage(supabase, {
      workspace_id: conv.workspace_id,
      channel: WEB_WIDGET_CHANNEL,
      sender_id: conv.visitor_id,
      sender_name: name,
      ...(conv.visitor_email ? { sender_email: conv.visitor_email } : {}),
      content: content.slice(0, 4000),
      external_thread_id: widgetThreadId(conv.id),
      timestamp: new Date().toISOString(),
      ...(conv.lead_id ? { lead_id: conv.lead_id } : {}),
      channel_metadata: {
        source: "website_widget",
        widget_id: conv.widget_id,
        widget_conversation_id: conv.id,
        visitor_id: conv.visitor_id,
        from_name: name,
        ...(conv.visitor_email ? { from_email: conv.visitor_email } : {}),
        ...(pageUrl ? { page_url: String(pageUrl).slice(0, 500) } : {}),
      },
    });
    // As mensagens por ler sobem pelo gatilho trg_increment_unread (direction = inbound).
    if (conv.inbox_conversation_id !== result.conversation_id) {
      await supabase.from("widget_conversations")
        .update({ inbox_conversation_id: result.conversation_id })
        .eq("id", conv.id);
    }
    return result.conversation_id;
  } catch (error) {
    console.warn(JSON.stringify({ event: "widget_inbox_mirror", direction: "inbound", error: String(error).slice(0, 200) }));
    return conv.inbox_conversation_id ?? null;
  }
}

/** Copia a resposta automática para a Caixa de entrada (sem autor, para o gatilho não a devolver ao widget). */
export async function mirrorAutomaticReply(
  supabase: Client,
  conv: Pick<WidgetConversationRow, "workspace_id">,
  inboxConversationId: string | null,
  content: string,
): Promise<void> {
  if (!inboxConversationId) return;
  try {
    const now = new Date().toISOString();
    await supabase.from("messages").insert({
      conversation_id: inboxConversationId,
      workspace_id: conv.workspace_id,
      direction: "outbound",
      content: content.slice(0, 4000),
      sender_id: null,
      sent_at: now,
    });
    await supabase.from("conversations")
      .update({ last_message_at: now, last_message_preview: content.slice(0, 100) })
      .eq("id", inboxConversationId);
  } catch (error) {
    console.warn(JSON.stringify({ event: "widget_inbox_mirror", direction: "outbound", error: String(error).slice(0, 200) }));
  }
}
