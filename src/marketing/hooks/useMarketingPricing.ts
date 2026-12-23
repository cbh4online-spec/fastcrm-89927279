import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  MARKETING_PACKS,
  MARKETING_PLANS,
  packFromPricingConfig,
  planFromPricingConfig,
  type MarketingPricingPack,
  type MarketingPricingPlan,
  type PricingConfigRow,
} from "@/marketing/data/pricingPlans";

export interface MarketingPricing {
  plans: MarketingPricingPlan[];
  packs: MarketingPricingPack[];
}

export function pricingFromRows(rows: PricingConfigRow[] | null | undefined): MarketingPricing {
  const plans = (rows ?? []).map(planFromPricingConfig).filter((p): p is MarketingPricingPlan => p !== null);
  const packs = (rows ?? []).map(packFromPricingConfig).filter((p): p is MarketingPricingPack => p !== null);
  return {
    plans: plans.length > 0 ? plans : MARKETING_PLANS,
    packs: plans.length > 0 ? packs : MARKETING_PACKS,
  };
}

/**
 * Planos e packs ativos de platform_pricing_config (Gestão de preços do super-admin).
 * Enquanto carrega, ou se a leitura falhar, devolve os valores de recurso.
 */
export function useMarketingPricing(): MarketingPricing {
  const { data } = useQuery({
    queryKey: ["marketing-pricing"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_pricing_config")
        .select("config_type, config_key, name, description, price_monthly, price_yearly, features, metadata, is_highlighted")
        .eq("is_active", true)
        .in("config_type", ["plan", "bundle"])
        .order("display_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as PricingConfigRow[];
    },
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  return pricingFromRows(data);
}
