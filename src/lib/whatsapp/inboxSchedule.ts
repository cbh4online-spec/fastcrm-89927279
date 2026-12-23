import { BROWSER_DISPATCH, INBOX_SCHEDULE_SOURCE } from "./scheduledSend";

const GROUP_ID = /.-group$/;

export interface InboxScheduleConversation {
  external_thread_id?: string | null | undefined;
  lead_id?: string | null | undefined;
  contact_id?: string | null | undefined;
  channel_metadata?: unknown;
  lead?: { id?: string | null | undefined; name?: string | null | undefined; phone?: string | null | undefined } | null | undefined;
  contact?: { name?: string | null | undefined } | null | undefined;
}

export interface InboxScheduleRow {
  to_phone: string;
  body: string;
  scheduled_at: string;
  conversation_id: string;
  lead_id: string | null;
  contact_id: string | null;
  target_type?: "group" | undefined;
  group_id?: string | undefined;
  reply_to_message_id?: string | null | undefined;
  metadata: Record<string, unknown>;
}

/**
 * Linha da fila para uma mensagem agendada na caixa de escrita da conversa.
 * Num grupo, o destino é o próprio grupo (`target_type = "group"`, sem lead nem contacto) e a
 * mensagem pode citar outra; numa conversa privada mantém-se o destino individual de sempre.
 * Devolve `null` quando a conversa não tem destino.
 */
export function buildInboxScheduleRow(input: {
  conversationId: string;
  conversation: InboxScheduleConversation;
  content: string;
  scheduledAtIso: string;
  replyToMessageId?: string | null | undefined;
  pauseConfirmed?: boolean | undefined;
}): InboxScheduleRow | null {
  const { conversation } = input;
  const meta = (conversation.channel_metadata ?? {}) as Record<string, unknown>;
  const isGroup = meta["is_group"] === true;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const groupName = str(meta["group_name"]) || "Grupo de WhatsApp";
  const reply = str(input.replyToMessageId) || null;
  const base = { body: input.content, scheduled_at: input.scheduledAtIso, conversation_id: input.conversationId };
  const common = { dispatch: BROWSER_DISPATCH, source: INBOX_SCHEDULE_SOURCE };

  if (isGroup) {
    const groupId = [str(conversation.external_thread_id), str(meta["group_id"])].find((id) => GROUP_ID.test(id));
    const legacy = str(meta["group_id"]) || str(conversation.external_thread_id);
    if (!groupId && !legacy) return null;
    return {
      ...base,
      to_phone: groupId ?? legacy,
      lead_id: null,
      contact_id: null,
      ...(groupId ? { target_type: "group" as const, group_id: groupId } : {}),
      ...(reply ? { reply_to_message_id: reply } : {}),
      metadata: { ...common, is_group: true, group_name: groupName, entity_type: null, entity_id: null, entity_name: groupName },
    };
  }

  const leadId = conversation.lead?.id ?? conversation.lead_id ?? null;
  const contactId = conversation.contact_id ?? null;
  const phone = str(meta["phone"]) || str(conversation.lead?.phone) || str(conversation.external_thread_id);
  if (!phone) return null;
  return {
    ...base,
    to_phone: phone,
    lead_id: leadId,
    contact_id: contactId,
    metadata: {
      ...common,
      // A pessoa confirmou «Enviar mesmo assim»: sem isto a base de dados cancela o agendamento.
      ...(input.pauseConfirmed ? { contact_pause_confirmed: true } : {}),
      is_group: false,
      entity_type: leadId ? "lead" : contactId ? "contact" : null,
      entity_id: leadId ?? contactId,
      entity_name: conversation.lead?.name || conversation.contact?.name || null,
    },
  };
}

/** Destino de uma linha da fila para mostrar em listas: grupo (com nome) ou número. */
export function scheduledTargetLabel(row: {
  to_phone: string;
  target_type?: string | null | undefined;
  group_id?: string | null | undefined;
  metadata?: Record<string, unknown> | null | undefined;
}): { isGroup: boolean; label: string; detail: string | null } {
  const meta = row.metadata ?? {};
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const isGroup = row.target_type === "group" || meta["is_group"] === true || GROUP_ID.test(row.to_phone ?? "");
  if (isGroup) return { isGroup, label: str(meta["group_name"]) || str(meta["entity_name"]) || "Grupo de WhatsApp", detail: null };
  const name = str(meta["entity_name"]);
  return { isGroup, label: row.to_phone, detail: name || null };
}
