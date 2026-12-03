// `signed_request` da Meta (callbacks de eliminação de dados e de desautorização).
// Formato: `<assinatura base64url>.<payload base64url>`, onde a assinatura é HMAC-SHA256
// do payload (texto base64url tal como chega) com o segredo da app.
// Puro (só Web Crypto): sem acesso à base de dados nem à rede, para poder ser testado.

export type SignedRequestPayload = {
  algorithm: string;
  user_id: string;
  issued_at?: number;
  [key: string]: unknown;
};

export type SignedRequestResult =
  | { ok: true; userId: string; issuedAt: number | null; payload: SignedRequestPayload }
  | { ok: false; reason: "missing" | "malformed" | "bad_algorithm" | "bad_signature" | "missing_user" };

const MAX_LENGTH = 8192;
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const USER_ID_RE = /^\d{1,64}$/;

export function base64UrlToBytes(text: string): Uint8Array | null {
  if (!BASE64URL_RE.test(text)) return null;
  try {
    const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
    return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}

/** Comparação em tempo constante (não termina no primeiro byte diferente). */
export function constantTimeEqual(left: Uint8Array, right: Uint8Array): boolean {
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) difference |= (left[index] ?? 0) ^ (right[index] ?? 0);
  return difference === 0;
}

/** Valida a assinatura e devolve o `user_id` (ID do utilizador do Facebook, à escala da app). */
export async function parseSignedRequest(signedRequest: string | null | undefined, appSecret: string): Promise<SignedRequestResult> {
  if (!signedRequest) return { ok: false, reason: "missing" };
  if (signedRequest.length > MAX_LENGTH) return { ok: false, reason: "malformed" };
  const parts = signedRequest.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: "malformed" };
  const [encodedSignature, encodedPayload] = parts;
  const signature = base64UrlToBytes(encodedSignature);
  const payloadBytes = base64UrlToBytes(encodedPayload);
  if (!signature || !payloadBytes) return { ok: false, reason: "malformed" };

  // A assinatura verifica-se antes de interpretar o conteúdo.
  const expected = await hmacSha256(appSecret, encodedPayload);
  if (!constantTimeEqual(signature, expected)) return { ok: false, reason: "bad_signature" };

  let payload: unknown;
  try {
    payload = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return { ok: false, reason: "malformed" };
  const data = payload as Record<string, unknown>;
  if (typeof data.algorithm !== "string" || data.algorithm.toUpperCase() !== "HMAC-SHA256") return { ok: false, reason: "bad_algorithm" };
  const userId = typeof data.user_id === "number" && Number.isSafeInteger(data.user_id) ? String(data.user_id) : data.user_id;
  if (typeof userId !== "string" || !USER_ID_RE.test(userId)) return { ok: false, reason: "missing_user" };
  const issuedAt = typeof data.issued_at === "number" && Number.isFinite(data.issued_at) ? data.issued_at : null;
  return { ok: true, userId, issuedAt, payload: { ...data, algorithm: data.algorithm, user_id: userId } as SignedRequestPayload };
}

/** Só para testes e ferramentas: produz um `signed_request` válido para o payload dado. */
export async function buildSignedRequest(payload: Record<string, unknown>, appSecret: string): Promise<string> {
  const encodedPayload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await hmacSha256(appSecret, encodedPayload);
  return `${bytesToBase64Url(signature)}.${encodedPayload}`;
}

/** Tipo de callback: desautorização pelo caminho `/deauthorize` ou por `?type=deauthorize`; caso contrário, eliminação. */
export function callbackKind(url: URL): "deletion" | "deauthorize" {
  const type = url.searchParams.get("type")?.toLowerCase();
  if (type === "deauthorize" || type === "deauth") return "deauthorize";
  return /\/deauthori[sz]e\/?$/i.test(url.pathname) ? "deauthorize" : "deletion";
}

/** Código de confirmação aleatório (128 bits, hex) devolvido à Meta e mostrado na página de estado. */
export function newConfirmationCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const CONFIRMATION_CODE_RE = /^[0-9a-f]{32}$/;

export function deletionStatusUrl(code: string, origin = "https://fastcrm.metodopare.ai"): string {
  return `${origin}/data-deletion?code=${encodeURIComponent(code)}`;
}
