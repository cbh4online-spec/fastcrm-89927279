/**
 * Regras de compra da ficha pública, iguais para todas as lojas:
 * - produtos sem entrega física (licenças, digitais) não mostram portes nem prazo de entrega;
 * - acima do valor definido pela loja (`product_page_config.quote_above_amount`), o botão de
 *   compra passa a «Pedir proposta».
 */
export const STORE_REQUEST_QUOTE_LABEL = "Pedir proposta";

const NON_PHYSICAL_TYPES = new Set([
  "digital",
  "download",
  "licenca",
  "license",
  "licence",
  "software",
  "saas",
]);

function normalizeType(value: unknown): string {
  return typeof value === "string"
    ? value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase()
    : "";
}

/** Produto digital ou licença: nada é enviado por transportadora. */
export function isNonPhysicalProduct(productType: unknown): boolean {
  return NON_PHYSICAL_TYPES.has(normalizeType(productType));
}

/** Valor a partir do qual a loja pede proposta; null = sem limite. */
export function parseQuoteAboveAmount(raw: unknown): number | null {
  const n = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw.replace(",", ".")) : NaN;
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(Math.min(n, 100_000_000) * 100) / 100;
}

/** O preço atinge o valor a partir do qual a loja só vende por proposta. */
export function requiresQuote(price: unknown, quoteAboveAmount: number | null | undefined): boolean {
  const amount = typeof price === "number" ? price : Number(price);
  if (!quoteAboveAmount || !Number.isFinite(amount)) return false;
  return amount >= quoteAboveAmount;
}
