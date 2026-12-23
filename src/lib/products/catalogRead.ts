import type { Product } from '@/types/product';
import { normalizeSearchTerm } from '@/lib/search/normalize';

export interface CatalogFilters {
  status?: string | undefined; productType?: string | undefined; category?: string | undefined; billingType?: string | undefined;
  storePublished?: boolean | undefined; searchWords?: string[] | undefined; sortBy?: string | undefined; sortDirection?: 'asc' | 'desc' | undefined;
  smart?: string | undefined; tag?: string | undefined; quick?: string | undefined;
}
export interface CatalogPage { items: Product[]; total: number }
export interface CatalogStats {
  total: number; totalValue: number; avgMargin: number; healthScore: number;
  withPrice: number; withCostCount: number; withImage: number; withCategory: number;
  byCategory: { name: string; value: number }[]; topMargin: { name: string; margin: number }[];
}
export interface CatalogIndicators {
  total: number; noPrice: number; noCost: number; negativeMargin: number;
  lowMargin: number; noImage: number; pendingUpdate: number;
}
export interface CatalogSummary { stats: CatalogStats; indicators: CatalogIndicators }

export function catalogSearchWords(raw: string): string[] {
  return normalizeSearchTerm(raw).replace(/[,()*\\]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 8);
}
export function hydrateCatalogImages(product: Product): Product {
  const inline = (product as Product & { product_images?: { url: string }[] | undefined }).product_images;
  return (!product.images?.length && inline?.length)
    ? { ...product, images: inline.map(i => i.url).filter(Boolean) } : product;
}

export async function readCatalogPage(
  client: { rpc: Function }, workspaceId: string, filters: CatalogFilters,
  offset: number, limit: number, canViewCost: boolean, mode: 'page' | 'ids' = 'page',
): Promise<CatalogPage> {
  const { data, error } = await client.rpc('product_catalog_read', {
    p_workspace_id: workspaceId, p_filters: filters, p_offset: offset, p_limit: limit,
    p_mode: mode, p_can_view_cost: canViewCost,
  });
  if (error) throw error;
  if (!data || !Array.isArray(data.items) || !Number.isFinite(data.total)) {
    throw new Error('Resposta de catálogo inválida. Atualize a listagem.');
  }
  return { items: data.items.map(hydrateCatalogImages), total: data.total };
}

/** Full reads are explicit (export/select all), never the initial page load. */
export async function readCatalogAll(
  client: { rpc: Function }, workspaceId: string, filters: CatalogFilters, canViewCost: boolean,
  mode: 'page' | 'ids' = 'page',
): Promise<Product[]> {
  const items: Product[] = [];
  let total: number | undefined;
  do {
    const page = await readCatalogPage(client, workspaceId, filters, items.length, 500, canViewCost, mode);
    total = page.total;
    if (!page.items.length) {
      if (items.length < total) throw new Error('O catálogo mudou durante a leitura. Tente novamente.');
      break;
    }
    items.push(...page.items);
  } while (items.length < total);
  return items;
}
