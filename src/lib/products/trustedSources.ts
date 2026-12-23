/**
 * Fontes de confiança do motor de produtos (tabela `product_trusted_sources`).
 * A normalização do domínio espelha a função SQL `product_enrichment_url_host`
 * e a restrição CHECK da coluna `domain`.
 */
export type TrustedSourceType = "manufacturer_site" | "authorized_distributor" | "supplier_site";

export const TRUSTED_SOURCE_TYPE_LABELS: Record<TrustedSourceType, string> = {
  authorized_distributor: "Distribuidor",
  manufacturer_site: "Fabricante",
  supplier_site: "Fornecedor",
};

const DOMAIN_PATTERN = /^([a-z0-9-]+\.)+[a-z]{2,}$/;

/**
 * Aceita um domínio ou um endereço completo e devolve o domínio em minúsculas,
 * sem protocolo, credenciais, porta, caminho nem «www.». Devolve null se não for válido.
 */
export function normalizeTrustedDomain(input: string): string | null {
  let value = (input ?? "").trim().toLowerCase();
  if (!value) return null;
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  value = value.split(/[/?#]/)[0]!;
  const at = value.lastIndexOf("@");
  if (at >= 0) value = value.slice(at + 1);
  value = value.replace(/:\d+$/, "").replace(/^www\./, "").replace(/\.$/, "");
  return DOMAIN_PATTERN.test(value) ? value : null;
}
