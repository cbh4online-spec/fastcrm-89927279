/**
 * Adiar conversas. Uma conversa está adiada enquanto `snoozed_until` não passar
 * e o cliente não escrever de novo: uma mensagem recebida depois de `snoozed_at`
 * traz a conversa de volta à lista, sem ninguém ter de a «acordar».
 * Na base de dados, o gatilho `messages_clear_conversation_snooze` limpa o adiamento
 * nesse momento; a regra aqui cobre o intervalo até a lista refrescar.
 */
export interface SnoozableConversation {
  snoozed_until?: string | null | undefined;
  snoozed_at?: string | null | undefined;
  last_message_at?: string | null | undefined;
  last_message_direction?: string | null | undefined;
}

const time = (value: string | null | undefined): number | null => {
  if (!value) return null;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? null : t;
};

export function isSnoozed(conversation: SnoozableConversation, now: Date): boolean {
  const until = time(conversation.snoozed_until);
  if (until === null || until <= now.getTime()) return false;
  const snoozedAt = time(conversation.snoozed_at);
  const lastMessage = time(conversation.last_message_at);
  const repliedSince =
    conversation.last_message_direction === "inbound" &&
    snoozedAt !== null &&
    lastMessage !== null &&
    lastMessage > snoozedAt;
  return !repliedSince;
}

/** A última mensagem é do cliente: a conversa está à espera de resposta. */
export function isUnreplied(conversation: { last_message_direction?: string | null | undefined }): boolean {
  return conversation.last_message_direction === "inbound";
}

export interface SnoozeOption {
  id: "1h" | "3h" | "tomorrow" | "next_week";
  label: string;
  until: Date;
}

function atNine(date: Date): Date {
  const d = new Date(date);
  d.setHours(9, 0, 0, 0);
  return d;
}

/** Opções rápidas, na hora local de quem está a usar. */
export function snoozeOptions(now: Date): SnoozeOption[] {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextMonday = new Date(now);
  const daysToMonday = ((8 - nextMonday.getDay()) % 7) || 7;
  nextMonday.setDate(nextMonday.getDate() + daysToMonday);
  return [
    { id: "1h", label: "Daqui a 1 hora", until: new Date(now.getTime() + 60 * 60 * 1000) },
    { id: "3h", label: "Daqui a 3 horas", until: new Date(now.getTime() + 3 * 60 * 60 * 1000) },
    { id: "tomorrow", label: "Amanhã às 9h", until: atNine(tomorrow) },
    { id: "next_week", label: "Segunda-feira às 9h", until: atNine(nextMonday) },
  ];
}
