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
 * Predefinição de disponibilidade da loja do workspace indicado
 * (store_settings.product_page_config.availability_default, lida pela view pública).
 * A query é partilhada (mesma chave) por todos os cartões da mesma loja.
 */
export function useStoreAvailabilityDefaultState(workspaceId: string | null | undefined): {
  storeDefault: StoreAvailabilityDefault;
  isLoading: boolean;
} {
  const { data, isLoading } = usePublicStoreSettings(workspaceId || "");
  const config = (data as { product_page_config?: unknown } | null | undefined)?.product_page_config;
  const storeDefault = useMemo(() => parseStoreAvailabilityDefault(config), [config]);
  return { storeDefault, isLoading: !!workspaceId && isLoading };
}

export function useStoreAvailabilityDefault(workspaceId: string | null | undefined): StoreAvailabilityDefault {
  return useStoreAvailabilityDefaultState(workspaceId).storeDefault;
}

/** Disponibilidade apresentada para um produto: definição do produto, senão predefinição da sua loja. */
export function useStoreAvailabilityDisplay(
  product: (AvailabilityFacts & { workspace_id?: string | null }) | null | undefined,
): StoreAvailabilityDisplay | null {
  const storeDefault = useStoreAvailabilityDefault(product?.workspace_id);
  return product ? storeAvailabilityDisplay(product, storeDefault) : null;
}
