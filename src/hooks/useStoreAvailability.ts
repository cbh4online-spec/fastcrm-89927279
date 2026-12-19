import { parseQuoteAboveAmount } from "@/lib/store/purchaseRules";
import { useMemo } from "react";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import {
  parseStoreAvailabilityDefault,
  storeAvailabilityDisplay,
  type AvailabilityFacts,
  type StoreAvailabilityDefault,
  type StoreAvailabilityDisplay,
} from "@/lib/store/storeAvailability";

/**
 * Predefinições de disponibilidade e prazos da loja do workspace indicado
 * (store_settings.product_page_config.availability_default/lead_times e delivery_business_days,
 * lidos pela view pública).
 * A query é partilhada (mesma chave) por todos os cartões da mesma loja.
 */
export function useStoreAvailabilityDefaultState(workspaceId: string | null | undefined): {
  storeDefault: StoreAvailabilityDefault;
  isLoading: boolean;
} {
  const { data, isLoading } = usePublicStoreSettings(workspaceId || "");
  const row = data as { product_page_config?: unknown; delivery_business_days?: unknown } | null | undefined;
  const config = row?.product_page_config;
  const sellerDays = row?.delivery_business_days;
  const storeDefault = useMemo(() => parseStoreAvailabilityDefault(config, sellerDays), [config, sellerDays]);
  return { storeDefault, isLoading: !!workspaceId && isLoading };
}

/** Valor a partir do qual a loja só vende por proposta (product_page_config.quote_above_amount); null = sem limite. */
export function useStoreQuoteAboveAmount(workspaceId: string | null | undefined): number | null {
  const { data } = usePublicStoreSettings(workspaceId || "");
  const config = (data as { product_page_config?: unknown } | null | undefined)?.product_page_config;
  return useMemo(
    () => parseQuoteAboveAmount((config as Record<string, unknown> | null | undefined)?.["quote_above_amount"]),
    [config],
  );
}

export function useStoreAvailabilityDefault(workspaceId: string | null | undefined): StoreAvailabilityDefault {
  return useStoreAvailabilityDefaultState(workspaceId).storeDefault;
}

/** Disponibilidade apresentada para um produto: definição do produto, senão predefinição da sua loja. */
export function useStoreAvailabilityDisplay(
  product: (AvailabilityFacts & { workspace_id?: string | null | undefined }) | null | undefined,
): StoreAvailabilityDisplay | null {
  const storeDefault = useStoreAvailabilityDefault(product?.workspace_id);
  return product ? storeAvailabilityDisplay(product, storeDefault) : null;
}
