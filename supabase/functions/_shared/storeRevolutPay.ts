/**
 * Revolut Pay na loja online (processado pela Stripe).
 * Regra pura, partilhada entre a loja (browser) e a create-store-checkout.
 *
 * - Moedas: só as de contas Stripe da UE. A libra exige uma conta do Reino Unido, por isso fica de fora.
 * - Subscrições: não é oferecido, porque o checkout só limita o método nos pagamentos únicos.
 *
 * Fonte: https://docs.stripe.com/payments/revolut-pay («Supported currencies»).
 */
const REVOLUT_PAY_CURRENCIES = new Set(["EUR", "RON", "HUF", "PLN", "DKK"]);

export function revolutPayAvailable(input: {
  currency: string | null | undefined;
  recurring: boolean;
}): boolean {
  return (
    !input.recurring &&
    REVOLUT_PAY_CURRENCIES.has((input.currency || "EUR").toUpperCase())
  );
}
