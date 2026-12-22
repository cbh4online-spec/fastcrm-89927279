/**
 * Klarna na loja online (processada pela Stripe): quando pode ser oferecida.
 * Regras puras, partilhadas entre a loja (browser) e a create-store-checkout, para a loja
 * nunca anunciar o que o pagamento depois recusa.
 *
 * Fonte dos limites e países: https://docs.stripe.com/payments/klarna («Payment options»).
 * A Klarna só aceita consumidores (B2C) e decide ela própria cada compra.
 */
import { normalizeCustomerNif } from "./storeCustomerTax.ts";

/** Valor máximo por compra em euros, por país do cliente (a opção com limite mais alto). */
const KLARNA_EUR_MAX: Readonly<Record<string, number>> = {
  AT: 10000,
  BE: 10000,
  DE: 10000,
  ES: 10000,
  FI: 10000,
  FR: 4500,
  GR: 4000,
  IE: 4000,
  IT: 4500,
  NL: 5000,
  PT: 4000,
};
const DEFAULT_COUNTRY = "PT";
const MIN_AMOUNT = 1;

export interface KlarnaPurchase {
  /** Total a pagar, já com portes e descontos. */
  total: number;
  currency?: string | null | undefined;
  /** País de entrega (ISO). Sem entrega física usa-se Portugal. */
  country?: string | null | undefined;
  recurring?: boolean | undefined;
  taxId?: unknown;
  company?: unknown;
}

/** Compra em nome de empresa: nome de empresa preenchido ou NIF que não é de pessoa singular (1, 2, 3 ou 45). */
export function isCompanyPurchase(taxId: unknown, company: unknown): boolean {
  if (typeof company === "string" && company.trim()) return true;
  const nif = normalizeCustomerNif(typeof taxId === "string" ? taxId : "");
  return nif !== "" && !/^([123]|45)/.test(nif);
}

/** Produto cobrado por subscrição (a mesma leitura na loja e no checkout do servidor). */
export function isRecurringBilling(billingType: unknown): boolean {
  return billingType === "recurring" || billingType === "subscription";
}

/** Motivo para a Klarna não servir esta compra; null = pode ser oferecida. */
export function klarnaProblem(p: KlarnaPurchase): string | null {
  if (p.recurring) return "A Klarna não está disponível para subscrições";
  if ((p.currency || "EUR").toUpperCase() !== "EUR")
    return "A Klarna só está disponível para compras em euros";
  if (isCompanyPurchase(p.taxId, p.company))
    return "A Klarna só está disponível para particulares";
  const max = KLARNA_EUR_MAX[(p.country || DEFAULT_COUNTRY).toUpperCase()];
  if (max === undefined)
    return "A Klarna não está disponível para o país de entrega";
  if (!(p.total >= MIN_AMOUNT))
    return "O valor é demasiado baixo para pagar com a Klarna";
  if (p.total > max) return `A Klarna aceita compras até ${max} €`;
  return null;
}
