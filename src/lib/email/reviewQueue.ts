/**
 * Regras dos «Emails para validar» (tabela email_review_queue), partilhadas pelo conector
 * e pela página. Um rascunho nunca é um envio: só o clique da pessoa em «Aprovar e enviar» envia.
 */

export const EMAIL_REVIEW_TABLE = "email_review_queue";
export const EMAIL_REVIEW_SOURCE_MCP = "mcp";
export const EMAIL_SUBJECT_MAX = 200;
export const EMAIL_BODY_MAX = 10000;

export type EmailReviewStatus =
  "pending" | "sending" | "sent" | "failed" | "cancelled";

export const EMAIL_REVIEW_STATUS_LABEL: Record<EmailReviewStatus, string> = {
  pending: "Por validar",
  sending: "A enviar",
  sent: "Enviado",
  failed: "Falhou",
  cancelled: "Cancelado",
};

const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;

export function normalizeEmail(
  value: string | null | undefined,
): string | null {
  const email = (value ?? "").trim().toLowerCase();
  return EMAIL_RE.test(email) ? email : null;
}

/** Campos por preencher ({{nome}}, [NOME], <nome>) não podem chegar a um cliente. */
export function hasUnfilledPlaceholder(text: string): boolean {
  return /\{\{[^}]*\}\}|\{[A-Za-z_][\w ]*\}|\[[A-ZÀ-Ú_ ]{3,}\]/.test(text);
}

export interface EmailDraftInput {
  subject: string;
  body: string;
}

/** Devolve a mensagem de erro (em português) ou null quando o rascunho pode ser guardado ou enviado. */
export function validateEmailDraft({
  subject,
  body,
}: EmailDraftInput): string | null {
  const s = subject.trim();
  const b = body.trim();
  if (!s) return "O assunto é obrigatório.";
  if (s.length > EMAIL_SUBJECT_MAX)
    return `O assunto não pode ter mais de ${EMAIL_SUBJECT_MAX} caracteres.`;
  if (/[\r\n]/.test(s)) return "O assunto não pode ter quebras de linha.";
  if (!b) return "O texto do email é obrigatório.";
  if (b.length > EMAIL_BODY_MAX)
    return `O texto não pode ter mais de ${EMAIL_BODY_MAX} caracteres.`;
  if (hasUnfilledPlaceholder(s) || hasUnfilledPlaceholder(b))
    return "O email tem campos por preencher.";
  return null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Texto simples → HTML seguro, para juntar a assinatura do workspace (que é HTML).
 * Sem assinatura o email segue como texto simples e esta função não é usada.
 */
export function plainTextToHtml(text: string): string {
  return escapeHtml(text.trim())
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1">$1</a>')
    .replace(/\r?\n/g, "<br/>");
}
