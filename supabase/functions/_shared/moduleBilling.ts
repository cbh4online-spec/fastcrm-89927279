export type ModuleBilling = "monthly" | "one_time";

export interface BillableModule {
  price_eur: number | null;
  one_time_price_eur: number | null;
  stripe_price_id: string | null;
  stripe_one_time_price_id: string | null;
}

export type CheckoutPlan =
  | { ok: true; mode: "subscription" | "payment"; billingType: "subscription" | "one_time"; priceId: string | null; unitAmountCents: number }
  | { ok: false; code: "price_not_configured" };

/** Decide como cobrar um módulo. Sem preço configurado → falha (nunca cobra 0 €). */
export function planModuleCheckout(mod: BillableModule, billing: ModuleBilling): CheckoutPlan {
  const isOneTime = billing === "one_time";
  const priceId = isOneTime ? mod.stripe_one_time_price_id : mod.stripe_price_id;
  const amount = Number(isOneTime ? mod.one_time_price_eur : mod.price_eur) || 0;
  if (!priceId && amount <= 0) return { ok: false, code: "price_not_configured" };
  return {
    ok: true,
    mode: isOneTime ? "payment" : "subscription",
    billingType: isOneTime ? "one_time" : "subscription",
    priceId: priceId || null,
    unitAmountCents: Math.round(amount * 100),
  };
}

/**
 * Preço por plano (marketplace_modules.pricing.by_plan_level): [nível 0 (free/starter), nível 1 (basic/growth), nível 2 (pro/agency/scale)].
 * 0 num nível = incluído no plano. Sem by_plan_level → null (usa o preço fixo do módulo).
 */
export function tierModulePrice(pricing: unknown, planLevel: number): number | null {
  const levels = (pricing as { by_plan_level?: unknown } | null)?.by_plan_level;
  if (!Array.isArray(levels) || levels.length === 0) return null;
  const idx = Math.max(0, Math.min(levels.length - 1, Math.floor(planLevel)));
  const v = Number(levels[idx]);
  return Number.isFinite(v) && v >= 0 ? v : null;
}
