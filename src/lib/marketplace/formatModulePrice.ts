import type { ModulePricing } from "@/types/marketplace";

/** Preço mostrado no Marketplace; com preço por plano mostra «desde X€/mês» e se há plano que o inclui. */
export function formatModulePrice(pricing: ModulePricing, suffix = "€/mês"): string {
  const tiers = (pricing.by_plan_level ?? []).filter((v) => Number.isFinite(v));
  if (tiers.length) {
    const paid = tiers.filter((v) => v > 0);
    if (!paid.length) return "Incluído";
    const included = tiers.some((v) => v === 0);
    return `desde ${Math.min(...paid)}${suffix}${included ? " · incluído no PRO" : ""}`;
  }
  if (pricing.type === "free" || pricing.base_price === 0) return "Grátis";
  return `${pricing.base_price}${suffix}`;
}
