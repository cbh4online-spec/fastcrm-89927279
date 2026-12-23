/**
 * Campos a gravar num produto que já existe, numa importação por SKU.
 * Só entram valores realmente fornecidos: um nome igual ao SKU (valor de recurso),
 * um preço em falta ou a zero e o estado nunca substituem o que já está no produto.
 */
export function buildExistingProductPatch(
  data: Record<string, unknown>,
  sku: string,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    if (key === "status") continue;
    if (key === "base_price" && !(typeof value === "number" && value > 0)) continue;
    if (key === "name" && typeof value === "string" && value.trim().toLowerCase() === sku.trim().toLowerCase()) continue;
    patch[key] = value;
  }
  return patch;
}

export { applyImportPrecedence, type ExistingProductSnapshot } from "./supplierAttributes";
