/**
 * Dados de faturação opcionais do cliente da loja (NIF e empresa), partilhados
 * entre o checkout (browser) e a create-store-checkout (servidor).
 */

/** Só dígitos; aceita «PT» à frente e espaços. Vazio → "". */
export function normalizeCustomerNif(raw: string | null | undefined): string {
  return String(raw ?? "")
    .trim()
    .replace(/^PT/i, "")
    .replace(/[\s.-]/g, "");
}

/** NIF português: 9 dígitos com dígito de controlo válido. */
export function isValidPtNif(nif: string): boolean {
  if (!/^\d{9}$/.test(nif)) return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += Number(nif[i]) * (9 - i);
  let check = 11 - (sum % 11);
  if (check >= 10) check = 0;
  return check === Number(nif[8]);
}

export const MAX_CUSTOMER_COMPANY = 120;

/**
 * Dados de faturação a guardar na encomenda (store_orders.billing_address).
 * null = o cliente não pediu fatura com NIF. Erro = NIF preenchido mas inválido.
 */
export function customerBillingFromInput(
  taxId: unknown,
  company: unknown,
): { ok: true; billing: { tax_id: string; company: string | null } | null } | { ok: false; error: string } {
  const nif = normalizeCustomerNif(typeof taxId === "string" ? taxId : "");
  const companyName = typeof company === "string" ? company.trim().slice(0, MAX_CUSTOMER_COMPANY) : "";
  if (!nif) return { ok: true, billing: null };
  if (!isValidPtNif(nif)) return { ok: false, error: "NIF inválido" };
  return { ok: true, billing: { tax_id: nif, company: companyName || null } };
}
