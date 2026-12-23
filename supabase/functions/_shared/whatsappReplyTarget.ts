// Resposta (citação) a uma mensagem WhatsApp concreta, pelo messageId da Z-API.
// Regras puras, partilhadas por whatsapp-zapi-send e pelos testes: a mensagem citada tem de
// existir na conversa do próprio destino, para nunca citar uma mensagem de outra conversa.

export const REPLY_SEND_MESSAGES = {
  INVALID_REPLY_TARGET: "A mensagem a que quer responder não é válida.",
  REPLY_TEXT_ONLY: "Só é possível responder a uma mensagem com texto.",
  REPLY_MESSAGE_NOT_FOUND: "A mensagem a que quer responder não foi encontrada nesta conversa.",
  REPLY_CHECK_FAILED: "Não foi possível confirmar a mensagem a que quer responder. Tente novamente.",
} as const;

export type ReplyTarget = { ok: true; messageId: string | null } | { ok: false };

/** `null` quando não há citação; recusa tudo o que não pareça um messageId da Z-API. */
export function parseReplyTarget(value: unknown): ReplyTarget {
  if (value === undefined || value === null || value === "") return { ok: true, messageId: null };
  if (typeof value !== "string") return { ok: false };
  const id = value.trim();
  return /^[A-Za-z0-9._:@=-]{4,200}$/.test(id) ? { ok: true, messageId: id } : { ok: false };
}

const digits = (v: string | null | undefined) => String(v ?? "").replace(/\D/g, "");

/** A conversa da mensagem citada é a conversa do destino deste envio? */
export function replyBelongsToTarget(
  quoted: { id: string; channel: string | null; external_thread_id: string | null } | null,
  target: { conversationId?: string | null; groupKeys: string[]; phone: string },
): boolean {
  if (!quoted || quoted.channel !== "whatsapp") return false;
  if (target.conversationId) return quoted.id === target.conversationId;
  const thread = quoted.external_thread_id ?? "";
  if (target.groupKeys.length) return target.groupKeys.includes(thread);
  const phone = digits(target.phone);
  return phone.length >= 9 && !/-group$|@g\.us$|@lid$/.test(thread) && digits(thread) === phone;
}
