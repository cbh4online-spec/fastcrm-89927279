// Regras puras das mensagens de entrada, sem dependências do telemóvel, para poderem ser testadas.

export type SignInProblem = "credentials" | "unconfirmed" | "offline" | "tooMany" | "unknown";

interface ErrorLike {
  name?: unknown;
  status?: unknown;
  code?: unknown;
  message?: unknown;
}

const NETWORK_TEXT = /network request failed|failed to fetch|load failed|network error|fetch failed/i;

/** Lê o erro devolvido pela entrada e diz, sem expor texto técnico, o que correu mal. */
export function classifySignInError(error: unknown): SignInProblem {
  const e = (typeof error === "object" && error !== null ? error : {}) as ErrorLike;
  const name = typeof e.name === "string" ? e.name : "";
  const code = typeof e.code === "string" ? e.code : "";
  const message = typeof e.message === "string" ? e.message : "";
  const status = typeof e.status === "number" ? e.status : null;

  if (name === "AuthRetryableFetchError" || status === 0 || NETWORK_TEXT.test(message)) return "offline";
  if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) return "credentials";
  if (code === "email_not_confirmed") return "unconfirmed";
  if (status === 429 || code === "over_request_rate_limit") return "tooMany";
  return "unknown";
}

export const SIGN_IN_MESSAGES: Record<SignInProblem, string> = {
  credentials: "Email ou palavra-passe incorretos.",
  unconfirmed: "Confirme primeiro o seu email, pela mensagem que recebeu ao criar a conta.",
  offline: "Sem ligação à internet. Verifique a ligação e tente de novo.",
  tooMany: "Demasiadas tentativas. Aguarde um minuto e tente de novo.",
  unknown: "Não foi possível entrar. Tente de novo dentro de momentos.",
};

export const SESSION_EXPIRED_MESSAGE = "A sua sessão expirou. Entre de novo para continuar.";
export const OFFLINE_MESSAGE = "Sem ligação à internet. Verifique a ligação e tente de novo.";

/** Um pedido de dados que falhou sem resposta do servidor é falta de ligação; com resposta, é outro problema. */
export function isOfflineFailure(error: unknown): boolean {
  const e = (typeof error === "object" && error !== null ? error : {}) as ErrorLike;
  if (typeof e.status === "number" && e.status > 0) return false;
  return e.name === "TypeError" || NETWORK_TEXT.test(typeof e.message === "string" ? e.message : "");
}

export function isUnauthorizedFailure(error: unknown): boolean {
  const e = (typeof error === "object" && error !== null ? error : {}) as ErrorLike;
  return e.status === 401;
}
