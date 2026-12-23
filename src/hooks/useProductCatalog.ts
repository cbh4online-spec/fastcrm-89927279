import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { readCatalogPage, hydrateCatalogImages, type CatalogFilters, type CatalogSummary } from '@/lib/products/catalogRead';
import type { Product } from '@/types/product';

export function useProductCatalog(filters: CatalogFilters, page: number, pageSize: number, canViewCost: boolean, enabled: boolean) {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  const basicFilters = { ...filters };
  delete basicFilters.smart; delete basicFilters.tag; delete basicFilters.quick;
  const pageQuery = useQuery({
    queryKey: ['products', ws, 'catalog-page', filters, page, pageSize, canViewCost],
    queryFn: () => readCatalogPage(supabase, ws!, filters, (page - 1) * pageSize, pageSize, canViewCost),
    enabled: !!ws && enabled, staleTime: 60_000,
    retry: (failureCount, error: any) => error?.code !== '57014' && failureCount < 1,
  });
  const summaryQuery = useQuery({
    queryKey: ['products', ws, 'catalog-summary', basicFilters, canViewCost],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('product_catalog_read', {
        p_workspace_id: ws!, p_filters: basicFilters as any, p_mode: 'summary', p_can_view_cost: canViewCost,
      });
      if (error) throw error;
      return data as unknown as CatalogSummary;
    }, enabled: !!ws && enabled && !!pageQuery.data, staleTime: 60_000,
    retry: (failureCount, error: any) => error?.code !== '57014' && failureCount < 1,
  });
  const facetsQuery = useQuery({
    queryKey: ['products', ws, 'catalog-facets'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('product_catalog_read', { p_workspace_id: ws!, p_mode: 'facets' });
      if (error) throw error;
      return data as unknown as { categories: string[]; tags: string[] };
    }, enabled: !!ws && enabled, staleTime: 60_000,
  });
  return { pageQuery, summaryQuery, facetsQuery };
}

/** Keep bulk actions/comparison correct when selection spans several pages. */
export function useSelectedCatalogProducts(ids: string[]) {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  return useQuery({
    queryKey: ['products', ws, 'catalog-selection', ids],
    queryFn: async () => {
      const products: Product[] = [];
      for (let offset = 0; offset < ids.length; offset += 100) {
        const batch = ids.slice(offset, offset + 100);
        const { data, error } = await supabase.from('products').select('*, product_images(url)')
          .eq('workspace_id', ws!).in('id', batch);
        if (error) throw error;
        products.push(...(data as Product[]).map(hydrateCatalogImages));
      }
      return products;
    }, enabled: !!ws && ids.length > 0, staleTime: 60_000,
  });
}
