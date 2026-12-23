/**
 * Validação dos valores colados nas definições do Stripe.
 * Evita os enganos mais comuns: colar o URL do webhook no lugar do segredo,
 * trocar a chave publicável pela secreta, ou misturar chaves de teste e de produção.
 */
export type StripeFieldKind = "publishable" | "secret" | "webhook";

export interface StripeFieldCheck {
  error: string | null;
  warning: string | null;
}

const PATTERNS: Record<StripeFieldKind, RegExp> = {
  publishable: /^pk_(test|live)_[A-Za-z0-9]{10,250}$/,
  secret: /^(sk|rk)_(test|live)_[A-Za-z0-9]{10,250}$/,
  webhook: /^whsec_[A-Za-z0-9]{10,200}$/,
};

const EXPECTED: Record<StripeFieldKind, string> = {
  publishable: "pk_live_ ou pk_test_",
  secret: "sk_live_, rk_live_, sk_test_ ou rk_test_",
  webhook: "whsec_",
};

export function checkStripeField(kind: StripeFieldKind, raw: string, testMode: boolean): StripeFieldCheck {
  const value = raw.trim();
  if (!value) return { error: null, warning: null };

  if (/^https?:\/\//i.test(value)) {
    return {
      error: kind === "webhook"
        ? "Colou o endereço (URL) do webhook. Aqui vai o segredo, que começa por whsec_ (no Stripe, ícone do olho no webhook)."
        : "Colou um endereço (URL). Aqui vai uma chave do Stripe.",
      warning: null,
    };
  }
  if (kind === "secret" && /^pk_/.test(value)) {
    return { error: "Esta é a chave publicável (pk_). Aqui vai a chave secreta (sk_ ou rk_).", warning: null };
  }
  if (kind === "publishable" && /^(sk|rk)_/.test(value)) {
    return { error: "Esta é uma chave secreta. Aqui vai a chave publicável (pk_).", warning: null };
  }
  if (kind !== "webhook" && /^whsec_/.test(value)) {
    return { error: "Este é um segredo de webhook (whsec_). Cole-o num dos campos de webhook, mais abaixo.", warning: null };
  }
  if (!PATTERNS[kind].test(value)) {
    return { error: `O valor deve começar por ${EXPECTED[kind]} e conter só letras e números.`, warning: null };
  }
  if (kind !== "webhook") {
    const isLive = /_live_/.test(value);
    if (testMode && isLive) {
      return { error: null, warning: "Chave de produção com o Modo de Teste ligado. Desligue o Modo de Teste para pagamentos reais." };
    }
    if (!testMode && !isLive) {
      return { error: null, warning: "Chave de teste com o Modo de Teste desligado. Os pagamentos não serão reais." };
    }
  }
  return { error: null, warning: null };
}
