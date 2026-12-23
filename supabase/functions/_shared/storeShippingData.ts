// Leitura (service role) das regras de envio e dos pesos dos produtos para o
// cálculo de portes da loja. O cálculo em si está em storeShipping.ts.
import type { ShippingCartLine, ShippingMethodConfig } from "./storeShipping.ts";
import { effectiveStoreAvailability, type StoreAvailabilityDefault } from "./storeAvailability.ts";
import { parseStoreOptions, validateStoreOptionSelection, withOptionAvailability } from "./storeProductOptions.ts";

const BASE_FIELDS =
  "id, name, description, is_active, base_price, free_shipping_threshold, estimated_delivery, sort_order, shipping_zones(name, countries, weight_rules, flat_price, is_active)";
/** service_type, applies_to e assembly_pricing vêm da migração 0252. */
const FULL_FIELDS = `${BASE_FIELDS}, service_type, applies_to, assembly_pricing`;
/** shipping_zones.postal_codes vem da migração 0271 (zonas por código postal). */
const POSTAL_FIELDS = FULL_FIELDS.replace("flat_price, is_active)", "flat_price, is_active, postal_codes)");

/** Coluna inexistente (migração por aplicar): PostgREST 42703 / PGRST204. */
export function isMissingColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" || /column .* does not exist/i.test(error.message || "");
}

/**
 * Métodos ativos de UMA loja (workspace). Se a migração 0252 ainda não estiver aplicada,
 * lê sem as colunas novas: todos os métodos ficam «transporte» sem regras, como antes.
 */
export async function loadShippingMethods(supabase: any, workspaceId: string): Promise<ShippingMethodConfig[]> {
  const run = (fields: string) =>
    supabase.from("shipping_methods").select(fields).eq("workspace_id", workspaceId).eq("is_active", true);
  let { data, error } = await run(POSTAL_FIELDS);
  if (error && isMissingColumnError(error)) ({ data, error } = await run(FULL_FIELDS));
  if (error && isMissingColumnError(error)) ({ data, error } = await run(BASE_FIELDS));
  if (error) throw new Error(`Erro ao carregar métodos de envio: ${error.message}`);
  return (data || []) as ShippingMethodConfig[];
}

/** Subscrições/serviços recorrentes não são enviados. */
export function productRequiresShipping(p: { billing_type?: string | null }): boolean {
  return !["recurring", "subscription"].includes(String(p.billing_type || "").toLowerCase());
}

export function toShippingLines(
  items: Array<{ productId: string; quantity: number; availabilityMode?: string | null }>,
  products: Array<{
    id: string;
    name: string;
    weight?: number | null;
    weight_gross?: number | null;
    billing_type?: string | null;
    product_type?: string | null;
    category_id?: string | null;
    store_category_id?: string | null;
  }>,
): ShippingCartLine[] {
  const lines: ShippingCartLine[] = [];
  for (const item of items) {
    const p = products.find((pr) => pr.id === item.productId);
    if (!p) continue;
    lines.push({
      productId: p.id,
      name: p.name,
      quantity: Number(item.quantity) || 0,
      weightGrossKg: p.weight_gross ?? null,
      weightKg: p.weight ?? null,
      requiresShipping: productRequiresShipping(p),
      availabilityMode: item.availabilityMode ?? null,
      productType: p.product_type ?? null,
      categoryId: p.store_category_id ?? p.category_id ?? null,
    });
  }
  return lines;
}

/**
 * Disponibilidade de uma linha para escolher métodos de entrega: a do valor escolhido
 * (opções v2), senão a do produto, senão a predefinição da loja; sem nada = «em stock».
 */
export function lineAvailabilityMode(
  product: { metadata?: unknown },
  options: unknown,
  storeDefault: StoreAvailabilityDefault,
): string {
  const groups = parseStoreOptions(product.metadata);
  const chosen = Array.isArray(options) ? (options as Array<{ kind?: unknown; group?: unknown; value?: unknown }>) : [];
  const facts = groups.length > 0 ? withOptionAvailability(product, validateStoreOptionSelection(groups, chosen).availability) : product;
  return effectiveStoreAvailability(facts as any, storeDefault)?.mode ?? "in_stock";
}

/**
 * Categoria-mãe de cada categoria de produto da MESMA loja (para o preço de montagem por
 * categoria valer nas subcategorias). Falha suave: sem leitura = só a categoria direta.
 */
export async function loadCategoryParents(supabase: any, workspaceId: string): Promise<Map<string, string | null>> {
  const parents = new Map<string, string | null>();
  try {
    const { data, error } = await supabase
      .from("product_categories")
      .select("id, parent_id")
      .eq("workspace_id", workspaceId)
      .limit(5000);
    if (error) return parents;
    for (const c of data || []) parents.set(String(c.id), c.parent_id ? String(c.parent_id) : null);
  } catch {
    // sem hierarquia
  }
  return parents;
}
