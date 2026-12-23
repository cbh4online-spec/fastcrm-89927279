/** Resposta a uma mensagem concreta (citação) na conversa da Inbox. */
export interface ReplyTarget {
  /** messageId da Z-API (`messages.external_message_id`) da mensagem citada. */
  externalId: string;
  author: string;
  preview: string;
}

export const REPLY_PREVIEW_MAX = 140;
const SWIPE_MIN_PX = 56;

/** Texto curto da mensagem citada; mensagens sem texto (imagem, áudio…) têm um rótulo próprio. */
export function replyPreviewText(content: string | null | undefined): string {
  const text = (content ?? "").replace(/\s+/g, " ").trim();
  if (!text) return "Mensagem sem texto";
  return text.length > REPLY_PREVIEW_MAX ? `${text.slice(0, REPLY_PREVIEW_MAX - 1)}…` : text;
}

/** Só se pode citar uma mensagem que tenha o identificador do WhatsApp. */
export function replyTargetFromMessage(
  message: { external_message_id?: string | null | undefined; content?: string | null | undefined },
  author: string,
): ReplyTarget | null {
  const externalId = (message.external_message_id ?? "").trim();
  if (!externalId) return null;
  return { externalId, author: author.trim() || "Participante", preview: replyPreviewText(message.content) };
}

/** Identificador da mensagem que esta mensagem cita (enviada pelo FastCRM ou recebida do WhatsApp). */
export function quotedReferenceId(metadata: unknown): string | null {
  const meta = (metadata ?? null) as Record<string, unknown> | null;
  if (!meta) return null;
  const own = typeof meta["reply_to_message_id"] === "string" ? meta["reply_to_message_id"].trim() : "";
  if (own) return own;
  const details = (meta["zapi_details"] ?? null) as Record<string, unknown> | null;
  const ref = details && typeof details["reference_message_id"] === "string" ? details["reference_message_id"].trim() : "";
  return ref || null;
}

/** Deslizar para a direita, quase na horizontal, conta como «Responder». */
export function isReplySwipe(dx: number, dy: number): boolean {
  return dx >= SWIPE_MIN_PX && Math.abs(dy) < dx / 2;
}
