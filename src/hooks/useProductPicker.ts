import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { fetchProductPickerResults, type ProductPickerOptions } from "@/lib/products/productReads";
import type { Product } from "@/types/product";

/**
 * Seletor de produtos com pesquisa no servidor (nome, SKU, código de barras,
 * categoria) em todo o catálogo do workspace. Devolve os primeiros resultados
 * e o total real, para encontrar produtos para lá do registo 1.000 sem
 * descarregar o catálogo inteiro.
 */
export function useProductPicker(opts: ProductPickerOptions & { enabled?: boolean | undefined }) {
  const { currentWorkspace } = useWorkspace();
  const { enabled = true, ...options } = opts;
  const key = {
    search: options.search?.trim() || "",
    status: options.status ?? "active",
    category: options.category ?? null,
    productType: options.productType ?? null,
    limit: options.limit ?? 50,
  };
  const query = useQuery({
    queryKey: ["products", currentWorkspace?.id, "picker", key],
    queryFn: async () => fetchProductPickerResults<Product>(supabase, currentWorkspace!.id, options),
    enabled: enabled && !!currentWorkspace?.id,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
  return {
    ...query,
    products: query.data?.rows ?? [],
    total: query.data?.total ?? 0,
  };
}
