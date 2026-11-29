// Mensagens recebidas (Messenger e Instagram) das Páginas ligadas → caixa de entrada do CRM.
import type { MessagingEvent } from "./core.ts";
import { type AdminClient, type MetaLeadAdsConfig, graphRequest, logMetaLeadAds } from "./pipeline.ts";
import { attachmentPlaceholder, copyMessageAttachments, initialAttachments } from "./media.ts";

/** Camada partilhada da caixa de entrada (`_shared/normalize-message.ts`), injetada por quem publica a função. */
// deno-lint-ignore no-explicit-any
export type NormalizeMessage = (admin: AdminClient, message: any) => Promise<{ is_duplicate: boolean; message_id?: string }>;

/** Trabalho que pode continuar depois de a resposta à Meta ter saído (cópia dos anexos). */
export type BackgroundRunner = (task: Promise<unknown>) => void;

export type MessagingOutcome = "stored" | "duplicate" | "ignored" | "transient";

/** Guarda uma mensagem recebida na conversa certa do workspace que ligou a Página (ou a conta de Instagram). */
export async function processMessagingEvent(
  admin: AdminClient,
  config: MetaLeadAdsConfig,
  event: MessagingEvent,
  normalize: NormalizeMessage,
  fetchImpl?: typeof fetch,
  runInBackground?: BackgroundRunner,
): Promise<MessagingOutcome> {
  const column = event.channel === "instagram" ? "instagram_account_id" : "page_id";
  const { data: page, error } = await admin.from("meta_lead_pages")
    .select("page_id, workspace_id, page_name, page_access_token, is_active, messaging_enabled")
    .eq(column, event.accountId).maybeSingle();
  if (error) return "transient";
  if (!page || !page.is_active || !page.messaging_enabled) return "ignored";

  // Perfil de quem escreveu (melhor esforço): sem ele a conversa aparece só com um número.
  let senderName: string | null = null;
  const social: Record<string, unknown> = {};
  if (page.page_access_token) {
    const fieldSets = event.channel === "instagram"
      ? ["name,username,profile_pic,follower_count,is_verified_user,is_user_follow_business", "name,username"]
      : ["name,first_name,last_name,profile_pic", "name,first_name,last_name"];
    for (const fields of fieldSets) {
      const profile = await graphRequest(config, page.page_access_token, event.senderId, { params: { fields }, fetchImpl });
      if (!profile.ok) continue;
      const data = profile.data as Record<string, unknown>;
      const parts = [data.first_name, data.last_name].filter((part): part is string => typeof part === "string" && !!part.trim());
      const username = typeof data.username === "string" && /^[A-Za-z0-9._]{1,30}$/.test(data.username) ? data.username : null;
      const name = typeof data.name === "string" && data.name.trim() ? data.name
        : parts.length ? parts.join(" ")
        : username ? `@${username}` : null;
      senderName = name ? name.trim().slice(0, 200) : null;
      if (username) social.instagram_username = username;
      if (typeof data.profile_pic === "string" && /^https:\/\//.test(data.profile_pic)) social.profile_pic = data.profile_pic.slice(0, 2000);
      if (typeof data.follower_count === "number") social.instagram_followers = data.follower_count;
      if (typeof data.is_verified_user === "boolean") social.instagram_verified = data.is_verified_user;
      if (typeof data.is_user_follow_business === "boolean") social.follows_business = data.is_user_follow_business;
      break;
    }
  }

  // Reconhecer a pessoa: ligação já guardada ou, no Instagram, o nome de utilizador de uma única ficha.
  let leadId: string | null = null;
  let contactId: string | null = null;
  try {
    const { data: identity } = await admin.rpc("meta_messaging_resolve_identity", {
      p_workspace_id: page.workspace_id, p_channel: event.channel, p_sender_id: event.senderId,
      p_username: (social.instagram_username as string | undefined) ?? null, p_display_name: senderName,
    });
    const resolved = (identity ?? {}) as { lead_id?: unknown; contact_id?: unknown };
    leadId = typeof resolved.lead_id === "string" ? resolved.lead_id : null;
    contactId = typeof resolved.contact_id === "string" ? resolved.contact_id : null;
  } catch {
    // sem reconhecimento a mensagem entra na mesma; a ficha pode ser ligada à mão
  }

  const attachments = initialAttachments(event.attachments);
  const threadId = `${event.channel}_${event.senderId}_${event.recipientId}`;
  try {
    const result = await normalize(admin, {
      workspace_id: page.workspace_id,
      channel: event.channel,
      sender_id: event.senderId,
      sender_name: senderName ?? undefined,
      content: event.text || (attachments.length ? attachmentPlaceholder(attachments[0].source_type) : ""),
      attachments,
      external_thread_id: threadId,
      ...(leadId ? { lead_id: leadId } : {}),
      ...(contactId ? { contact_id: contactId } : {}),
      external_message_id: event.messageId ?? undefined,
      timestamp: event.timestamp,
      channel_metadata: {
        source: "meta_page",
        page_id: page.page_id,
        page_name: page.page_name,
        sender_id: event.senderId,
        recipient_id: event.recipientId,
        contact_name: senderName,
        // `from_name` é o campo que a caixa de entrada mostra como nome da conversa.
        ...(senderName ? { from_name: senderName } : {}),
        ...social,
        [`${event.channel}_sender_id`]: event.senderId,
        [`${event.channel}_recipient_id`]: event.recipientId,
      },
    });
    // Conversas já existentes ganham o que entretanto se soube: nome, perfil e a ficha reconhecida.
    if (senderName || leadId || contactId || Object.keys(social).length) {
      try {
        const { data: conversation } = await admin.from("conversations").select("id, lead_id, contact_id, channel_metadata")
          .eq("workspace_id", page.workspace_id).eq("external_thread_id", threadId).maybeSingle();
        if (conversation) {
          const metadata = (conversation.channel_metadata ?? {}) as Record<string, unknown>;
          const next: Record<string, unknown> = { ...metadata, ...social, ...(senderName ? { from_name: senderName, contact_name: senderName } : {}) };
          const changes: Record<string, unknown> = {};
          if (JSON.stringify(next) !== JSON.stringify(metadata)) changes.channel_metadata = next;
          // Nunca troca uma ficha que alguém já ligou à conversa.
          if (!conversation.lead_id && !conversation.contact_id) {
            if (leadId) changes.lead_id = leadId;
            else if (contactId) changes.contact_id = contactId;
          }
          if (Object.keys(changes).length) await admin.from("conversations").update(changes).eq("id", conversation.id);
        }
      } catch {
        // é um extra; a mensagem já ficou guardada
      }
    }
    // Cópia dos anexos para o FastCRM (os endereços da Meta expiram). Corre depois da resposta à Meta,
    // para o webhook não demorar; se falhar, o anexo fica com o endereço original.
    if (!result.is_duplicate && result.message_id && attachments.length) {
      const task = copyMessageAttachments(admin, {
        workspaceId: page.workspace_id, messageId: result.message_id, channel: event.channel,
        timestamp: event.timestamp, attachments,
      }, fetchImpl).catch(() => logMetaLeadAds("message_media_copy_error"));
      if (runInBackground) runInBackground(task);
      else await task;
    }
    return result.is_duplicate ? "duplicate" : "stored";
  } catch {
    logMetaLeadAds("message_store_error");
    return "transient";
  }
}
