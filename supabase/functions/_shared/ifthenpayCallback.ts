/**
 * Regras puras do callback Ifthenpay (sem I/O, testáveis em Vitest).
 */

/** Parâmetros que nunca podem ficar gravados (registos, metadata do pagamento). */
const SECRET_PARAMS = new Set(["key", "anti_phishing_key", "antiphishingkey", "chave"]);

/** Cópia dos parâmetros do callback sem a chave anti-phishing. */
export function redactCallbackParams(params: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (SECRET_PARAMS.has(k.toLowerCase())) continue;
    out[k] = v;
  }
  return out;
}

/** Comparação em tempo constante (o tamanho só é revelado quando difere). */
export function constantTimeEqual(expected: string, provided: string): boolean {
  if (!expected || !provided || expected.length !== provided.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) {
    mismatch |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return mismatch === 0;
}
