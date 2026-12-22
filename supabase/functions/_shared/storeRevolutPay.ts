/**
 * Revolut Pay na loja online (processado pela Stripe): moedas aceites numa conta da UE ou do Reino Unido.
 * Regra pura, partilhada entre a loja (browser) e a create-store-checkout.
 * Fonte: https://docs.stripe.com/payments/revolut-pay («Supported currencies»).
 */
const REVOLUT_PAY_CURRENCIES = new Set([
  "EUR",
  "GBP",
  "RON",
  "HUF",
  "PLN",
  "DKK",
]);

export function revolutPaySupportsCurrency(
  currency: string | null | undefined,
): boolean {
  return REVOLUT_PAY_CURRENCIES.has((currency || "EUR").toUpperCase());
}
