import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  fetchProductCatalogIndex,
  fetchProductsByIds,
  fetchProductsPage,
} from "@/lib/products/productListFetch";
import {
  PRODUCT_SELECTION_COLUMNS,
  hydrateImages,
  isComputedSmartFilter,
  type PendingUpdateContext,
  type ProductIndexRow,
  type ProductListFilters,
} from "@/lib/products/productListQuery";
import type { Product } from "@/types/product";

/** Prefixo comum: as mutações que invalidam ["products"] também refrescam estas consultas. */
export const PRODUCTS_PAGE_KEY = "products";

function baseFiltersOf(filters: ProductListFilters): ProductListFilters {
  const { activeFilterId: _a, sortBy: _s, sortDirection: _d, ...base } = filters;
  return base;
}

/**
 * Índice leve de todo o catálogo que cumpre os filtros base (sem filtro
 * inteligente/etiqueta). Alimenta o resumo, os indicadores e os filtros calculados.
 */
export function useProductCatalogIndex(filters: ProductListFilters, enabled = true) {
  const { currentWorkspace } = useWorkspace();
  const base = baseFiltersOf(filters);
  return useQuery({
    queryKey: [PRODUCTS_PAGE_KEY, currentWorkspace?.id, "index", base],
    queryFn: async () => fetchProductCatalogIndex(supabase, currentWorkspace!.id, base),
    enabled: enabled && !!currentWorkspace?.id,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

/**
 * Página da listagem de produtos com paginação no servidor (`.range()`) e
 * contagem exata. `index` só é preciso para os filtros calculados.
 */
export function useProductsPage(
  filters: ProductListFilters,
  page: number,
  pageSize: number,
  opts: { pending: PendingUpdateContext; index?: ProductIndexRow[]; indexReady: boolean },
) {
  const { currentWorkspace } = useWorkspace();
  const computed = isComputedSmartFilter(filters.activeFilterId);
  return useQuery({
    queryKey: [
      PRODUCTS_PAGE_KEY,
      currentWorkspace?.id,
      "page",
      filters,
      page,
      pageSize,
      // Filtros calculados dependem do índice e das permissões.
      computed ? { canView: opts.pending.canViewCostMargin, research: opts.pending.recentResearchIds?.size ?? null, indexSize: opts.index?.length ?? null } : null,
    ],
    queryFn: async () =>
      fetchProductsPage<Product>(supabase, currentWorkspace!.id, filters, page, pageSize, {
        pending: opts.pending,
        index: computed ? opts.index : undefined,
      }),
    enabled: !!currentWorkspace?.id && (!computed || opts.indexReady),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

/** Dados leves dos produtos selecionados (podem estar em várias páginas). */
export function useSelectedProducts(selectedIds: string[]) {
  const { currentWorkspace } = useWorkspace();
  const key = [...selectedIds].sort();
  return useQuery({
    queryKey: [PRODUCTS_PAGE_KEY, currentWorkspace?.id, "selection", key],
    queryFn: async () => {
      const rows = await fetchProductsByIds<Product>(supabase, currentWorkspace!.id, selectedIds, PRODUCT_SELECTION_COLUMNS);
      return hydrateImages(rows);
    },
    enabled: !!currentWorkspace?.id && selectedIds.length > 0,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}
