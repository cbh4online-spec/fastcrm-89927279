import { describe, expect, it } from "vitest";
import {
  FALLBACK_PRICING_ROWS,
  MARKETING_PACKS,
  MARKETING_PLANS,
  formatEuro,
  parseIncludedUsers,
  planDisplayName,
  planFromPricingConfig,
} from "./pricingPlans";
import { pricingFromRows } from "@/marketing/hooks/useMarketingPricing";
import { parseTrialPlanParam } from "@/lib/onboardingIntent";

describe("preços do site", () => {
  it("formata euros com espaço nos milhares", () => {
    expect(formatEuro(79)).toBe("79 €");
    expect(formatEuro(1826)).toBe("1 826 €");
    expect(formatEuro(12.5)).toBe("12,50 €");
  });

  it("lê utilizadores incluídos e preço por extra", () => {
    expect(parseIncludedUsers(["2 Utilizadores incluídos (12€/extra)"])).toEqual({ included: 2, extra: 12 });
    expect(parseIncludedUsers(["Sem utilizadores"])).toBeNull();
    expect(planDisplayName("FASTCRM GROW")).toBe("Grow");
  });

  it("recurso igual à gestão de preços do super-admin (14 dez 2026)", () => {
    expect(MARKETING_PLANS.map((p) => [p.name, p.price])).toEqual([
      ["Start", "79 €"],
      ["Grow", "179 €"],
      ["Pro", "349 €"],
    ]);
    expect(MARKETING_PLANS[1]!.highlight).toBe(true);
    expect(MARKETING_PLANS[0]!.sub).toBe("/mês · 2 utilizadores incluídos · 12 € por utilizador extra");
    expect(MARKETING_PLANS[2]!.annualNote).toBe("ou 3 560 €/ano com faturação anual");
    expect(MARKETING_PLANS.every((p) => !p.features.some((f) => /utilizadores incluídos/i.test(f)))).toBe(true);
    expect(MARKETING_PACKS).toHaveLength(6);
  });

  it("os botões de trial levam a um plano que o registo aceita", () => {
    for (const p of MARKETING_PLANS) {
      const plano = new URL(p.ctaHref, "https://x").searchParams.get("plano");
      expect(parseTrialPlanParam(plano)).not.toBeNull();
    }
  });

  it("usa os valores da tabela quando chegam e o recurso quando não há planos", () => {
    const rows = FALLBACK_PRICING_ROWS.map((r) => (r.config_key === "starter" ? { ...r, price_monthly: 89 } : r));
    expect(pricingFromRows(rows).plans[0]!.price).toBe("89 €");
    expect(pricingFromRows([]).plans).toBe(MARKETING_PLANS);
    expect(pricingFromRows(undefined).packs).toBe(MARKETING_PACKS);
    expect(planFromPricingConfig({ ...FALLBACK_PRICING_ROWS[0], price_monthly: null } as never)).toBeNull();
  });
});
