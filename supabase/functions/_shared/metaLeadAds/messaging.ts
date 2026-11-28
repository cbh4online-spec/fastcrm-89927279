// Mensagens recebidas (Messenger e Instagram) das Páginas ligadas → caixa de entrada do CRM.
import type { MessagingEvent } from "./core.ts";
import { type AdminClient, type MetaLeadAdsConfig, graphRequest, logMetaLeadAds } from "./pipeline.ts";

/** Camada partilhada da caixa de entrada (`_shared/normalize-message.ts`), injetada por quem publica a função. */
// deno-lint-ignore no-explicit-any
export type NormalizeMessage = (admin: AdminClient, message: any) => Promise<{ is_duplicate: boolean }>;

export type MessagingOutcome = "stored" | "duplicate" | "ignored" | "transient";

/** Guarda uma mensagem recebida na conversa certa do workspace que ligou a Página (ou a conta de Instagram). */
export async function processMessagingEvent(
  admin: AdminClient,
  config: MetaLeadAdsConfig,
  event: MessagingEvent,
  normalize: NormalizeMessage,
  fetchImpl?: typeof fetch,
): Promise<MessagingOutcome> {
  const column = event.channel === "instagram" ? "instagram_account_id" : "page_id";
  const { data: page, error } = await admin.from("meta_lead_pages")
    .select("page_id, workspace_id, page_name, page_access_token, is_active, messaging_enabled")
    .eq(column, event.accountId).maybeSingle();
  if (error) return "transient";
  if (!page || !page.is_active || !page.messaging_enabled) return "ignored";

  // Nome de quem escreveu (melhor esforço): sem ele a conversa aparece só com um número.
  let senderName: string | null = null;
  if (page.page_access_token) {
    const profile = await graphRequest(config, page.page_access_token, event.senderId, {
      params: { fields: event.channel === "instagram" ? "name,username" : "first_name,last_name" },
      fetchImpl,
    });
    if (profile.ok) {
      const data = profile.data as { name?: unknown; username?: unknown; first_name?: unknown; last_name?: unknown };
      const parts = [data.first_name, data.last_name].filter((part): part is string => typeof part === "string" && !!part.trim());
      const name = typeof data.name === "string" && data.name.trim() ? data.name
        : parts.length ? parts.join(" ")
        : typeof data.username === "string" && data.username.trim() ? `@${data.username}` : null;
      senderName = name ? name.trim().slice(0, 200) : null;
    }
  }

  try {
    const result = await normalize(admin, {
      workspace_id: page.workspace_id,
      channel: event.channel,
      sender_id: event.senderId,
      sender_name: senderName ?? undefined,
      content: event.text || (event.attachments.length ? "[anexo]" : ""),
      attachments: event.attachments,
      external_thread_id: `${event.channel}_${event.senderId}_${event.recipientId}`,
      external_message_id: event.messageId ?? undefined,
      timestamp: event.timestamp,
      channel_metadata: {
        source: "meta_page",
        page_id: page.page_id,
        page_name: page.page_name,
        sender_id: event.senderId,
        recipient_id: event.recipientId,
        contact_name: senderName,
        [`${event.channel}_sender_id`]: event.senderId,
        [`${event.channel}_recipient_id`]: event.recipientId,
      },
    });
    return result.is_duplicate ? "duplicate" : "stored";
  } catch {
    logMetaLeadAds("message_store_error");
    return "transient";
  }
}
