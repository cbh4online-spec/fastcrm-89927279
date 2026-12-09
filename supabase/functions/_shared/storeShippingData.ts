// Leitura (service role) das regras de envio e dos pesos dos produtos para o
// cálculo de portes da loja. O cálculo em si está em storeShipping.ts.
import type { ShippingCartLine, ShippingMethodConfig } from "./storeShipping.ts";

export async function loadShippingMethods(supabase: any, workspaceId: string): Promise<ShippingMethodConfig[]> {
  const { data, error } = await supabase
    .from("shipping_methods")
    .select(
      "id, name, is_active, base_price, free_shipping_threshold, estimated_delivery, sort_order, shipping_zones(name, countries, weight_rules, flat_price, is_active)",
    )
    .eq("workspace_id", workspaceId)
    .eq("is_active", true);
  if (error) throw new Error(`Erro ao carregar métodos de envio: ${error.message}`);
  return (data || []) as ShippingMethodConfig[];
}

/** Subscrições/serviços recorrentes não são enviados. */
export function productRequiresShipping(p: { billing_type?: string | null }): boolean {
  return !["recurring", "subscription"].includes(String(p.billing_type || "").toLowerCase());
}

export function toShippingLines(
  items: Array<{ productId: string; quantity: number }>,
  products: Array<{ id: string; name: string; weight?: number | null; weight_gross?: number | null; billing_type?: string | null }>,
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
    });
  }
  return lines;
}
