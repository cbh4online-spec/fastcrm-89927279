import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useStoreAvailabilityDefault } from "@/hooks/useStoreAvailability";
import { effectiveStoreAvailability } from "@/lib/store/storeAvailability";
import { shippingSetupWarnings, type ShippingMethodConfig, type ShippingSetupProduct } from "@/lib/store/storeShipping";

const PAGE = 1000;
const MAX_ROWS = 20_000;

interface PublishedRow {
  id: string;
  name: string;
  weight: number | null;
  weight_gross: number | null;
  billing_type: string | null;
  product_type: string | null;
  store_category_id: string | null;
  store_availability: unknown;
}

/** Produtos publicados da loja do workspace atual (só os campos usados nos avisos de envio). */
export function useStorePublishedShippingFacts(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["store-shipping-facts", workspaceId],
    enabled: !!workspaceId,
    staleTime: 60_000,
    queryFn: async () => {
      const rows: PublishedRow[] = [];
      for (let from = 0; from < MAX_ROWS; from += PAGE) {
        const { data, error } = await (supabase as any)
          .from("products")
          .select("id, name, weight, weight_gross, billing_type, product_type, store_category_id, store_availability:metadata->store_availability")
          .eq("workspace_id", workspaceId)
          .eq("store_published", true)
          .eq("status", "active")
          .order("id")
          .range(from, from + PAGE - 1);
        if (error) throw error;
        rows.push(...((data || []) as PublishedRow[]));
        if (!data || data.length < PAGE) break;
      }
      return rows;
    },
  });
}

/** Avisos de configuração de envios da loja do workspace atual. */
export function useShippingSetupWarnings(methods: ShippingMethodConfig[]) {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const { data: rows, isLoading, isError } = useStorePublishedShippingFacts(workspaceId);
  const storeDefault = useStoreAvailabilityDefault(workspaceId);
  const warnings = useMemo(() => {
    if (!rows) return [];
    const products: ShippingSetupProduct[] = rows.map((r) => ({
      id: r.id,
      name: r.name,
      weight: r.weight,
      weight_gross: r.weight_gross,
      billing_type: r.billing_type,
      productType: r.product_type,
      categoryId: r.store_category_id,
      availabilityMode: effectiveStoreAvailability({ store_availability: r.store_availability } as any, storeDefault)?.mode ?? "in_stock",
    }));
    return shippingSetupWarnings(methods, products);
  }, [rows, methods, storeDefault]);
  return { warnings, isLoading, isError, productCount: rows?.length ?? 0 };
}
