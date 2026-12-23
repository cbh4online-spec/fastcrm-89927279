// Responder a uma conversa do Messenger ou do Instagram de uma Página ligada em Meta → Formulários.
// Só membros da organização; o envio usa o token da Página (nunca devolvido) e respeita as regras da Meta.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { corsHeaders } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/security.ts";
import { readWebhookConfig } from "../_shared/metaLeadAds/handler.ts";
import { isMetaId, metaAppSecretProof, META_GRAPH_VERSION } from "../_shared/metaLeadAds/core.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const Body = z.object({ conversationId: z.string().uuid(), message: z.string().trim().min(1).max(2000) });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    const auth = await requireAuth(req);
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "invalid_input", message: "Mensagem inválida." }, 400);
    const { conversationId, message } = parsed.data;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: conversation } = await admin.from("conversations")
      .select("id, workspace_id, channel, channel_metadata").eq("id", conversationId).maybeSingle();
    if (!conversation) return json({ error: "not_found", message: "Conversa não encontrada." }, 404);
    const [{ data: isSuper }, { data: isMember }] = await Promise.all([
      admin.rpc("is_super_admin", { _user_id: auth.userId }),
      admin.rpc("is_workspace_member", { _user_id: auth.userId, _workspace_id: conversation.workspace_id }),
    ]);
    if (!isMember && !isSuper) return json({ error: "forbidden", message: "Sem acesso a esta conversa." }, 403);

    const meta = (conversation.channel_metadata ?? {}) as { source?: unknown; page_id?: unknown; sender_id?: unknown };
    if (!["messenger", "instagram"].includes(conversation.channel) || meta.source !== "meta_page" || !isMetaId(meta.page_id) || !isMetaId(meta.sender_id)) {
      return json({ error: "not_meta_conversation", message: "Esta conversa não veio de uma Página ligada à Meta." }, 400);
    }
    const { data: page } = await admin.from("meta_lead_pages")
      .select("page_id, page_access_token, is_active, messaging_enabled")
      .eq("page_id", meta.page_id).eq("workspace_id", conversation.workspace_id).maybeSingle();
    if (!page?.is_active || !page.messaging_enabled || !page.page_access_token) {
      return json({ error: "not_connected", message: "A Página desta conversa já não está ligada para mensagens. Volte a ligá-la em Meta → Formulários." }, 400);
    }
    const webhook = readWebhookConfig((name) => Deno.env.get(name));
    if (!webhook.appSecret) return json({ error: "not_configured", message: "A ligação à Meta não está configurada no servidor." }, 503);

    const url = new URL(`https://graph.facebook.com/${META_GRAPH_VERSION}/${page.page_id}/messages`);
    url.searchParams.set("appsecret_proof", await metaAppSecretProof(webhook.appSecret, page.page_access_token));
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${page.page_access_token}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ recipient: { id: meta.sender_id }, messaging_type: "RESPONSE", message: { text: message } }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const code = result?.error?.code;
      const subcode = result?.error?.error_subcode;
      console.warn(JSON.stringify({ event: "meta_messages_send", category: "graph_http", http_status: response.status,
        ...(Number.isSafeInteger(code) ? { meta_error_code: code } : {}), ...(Number.isSafeInteger(subcode) ? { meta_error_subcode: subcode } : {}) }));
      // 2018278: fora da janela de 24 horas em que a Meta permite responder.
      const outsideWindow = subcode === 2018278 || (code === 10 && subcode === 2018278);
      return json({
        error: outsideWindow ? "outside_window" : "send_failed",
        message: outsideWindow
          ? "Já passaram mais de 24 horas desde a última mensagem desta pessoa. A Meta só deixa responder dentro desse prazo."
          : code === 190 ? "O acesso à Página expirou. Volte a ligá-la em Meta → Formulários."
          : "A Meta não aceitou a mensagem. Tente de novo dentro de momentos.",
      }, 502);
    }

    const now = new Date().toISOString();
    const externalId = typeof result?.message_id === "string" ? result.message_id.slice(0, 500) : null;
    const { data: saved } = await admin.from("messages").insert({
      conversation_id: conversation.id, workspace_id: conversation.workspace_id, direction: "outbound",
      content: message, sender_id: auth.userId, sent_at: now, external_message_id: externalId,
    }).select("id").single();
    await admin.from("conversations").update({ last_message_at: now, last_message_preview: message.slice(0, 100) }).eq("id", conversation.id);
    return json({ ok: true, messageId: saved?.id ?? null });
  } catch (error) {
    if (error instanceof Response) return error;
    console.warn(JSON.stringify({ event: "meta_messages_send", category: "unexpected" }));
    return json({ error: "unexpected", message: "Ocorreu um erro inesperado." }, 500);
  }
});
