import { sanitizeIlikeTerm } from "@/lib/contacts/searchFilter";
import { applySearchNormWords } from "@/lib/search/searchNorm";

/**
 * Filtros e ordenação de leituras de produtos fora da listagem principal
 * (`useProducts`, seletores de faturas/propostas/POS). A listagem de Produtos
 * usa `product_catalog_read` (ver `src/components/products/AGENTS.md`).
 *
 * Os filtros são aplicados na própria consulta, antes de `.range()`, para que
 * a leitura em blocos e a contagem exata abranjam o catálogo inteiro do workspace.
 */

export type ProductSortBy = "name" | "base_price" | "updated_at";

export interface ProductListFilters {
  status?: string | undefined;
  productType?: string | undefined;
  category?: string | undefined;
  /** Várias categorias pelo nome (ex.: uma categoria e as suas subcategorias). */
  categories?: string[] | undefined;
  billingType?: string | undefined;
  storePublished?: boolean | undefined;
  search?: string | undefined;
  sortBy?: ProductSortBy | string | undefined;
  sortDirection?: "asc" | "desc" | undefined;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyQuery = any;

/** Condição "ou" da pesquisa sem `search_norm`: nome, SKU, código de barras, GTIN, MPN e categoria. */
export function legacySearchOrGroup(search: string): string {
  const t = sanitizeIlikeTerm(search);
  return ["name", "sku", "barcode", "gtin", "mpn", "category"]
    .map((c) => `${c}.ilike.%${t}%`)
    .join(",");
}

export interface ApplyFiltersContext {
  workspaceId: string;
  /** Palavras de `search_norm` (ou null para o filtro antigo). */
  searchNormWords?: string[] | null | undefined;
}

/** Isolamento por workspace, filtros e pesquisa. NÃO aplica ordenação nem paginação. */
export function applyProductFilters(
  query: AnyQuery,
  filters: ProductListFilters,
  ctx: ApplyFiltersContext,
): AnyQuery {
  let q = query.eq("workspace_id", ctx.workspaceId);
  if (filters.status && filters.status !== "all")
    q = q.eq("status", filters.status);
  if (filters.productType && filters.productType !== "all")
    q = q.eq("product_type", filters.productType);
  if (filters.category && filters.category !== "all")
    q = q.eq("category", filters.category);
  if (filters.categories) q = q.in("category", filters.categories);
  if (filters.billingType && filters.billingType !== "all")
    q = q.eq("billing_type", filters.billingType);
  if (filters.storePublished !== undefined)
    q = q.eq("store_published", filters.storePublished);

  const search = filters.search?.trim();
  if (search) {
    if (ctx.searchNormWords && ctx.searchNormWords.length)
      q = applySearchNormWords(q, ctx.searchNormWords);
    else if (sanitizeIlikeTerm(search)) q = q.or(legacySearchOrGroup(search));
  }
  return q;
}

export function normalizeSort(filters: ProductListFilters): {
  column: ProductSortBy;
  ascending: boolean;
} {
  const column: ProductSortBy =
    filters.sortBy === "name" || filters.sortBy === "base_price"
      ? filters.sortBy
      : "updated_at";
  return { column, ascending: filters.sortDirection === "asc" };
}

/** Ordenação estável: coluna pedida e depois `id`, para não haver repetidos nem saltos entre blocos. */
export function applyProductSort(
  query: AnyQuery,
  filters: ProductListFilters,
): AnyQuery {
  const { column, ascending } = normalizeSort(filters);
  return query
    .order(column, { ascending, nullsFirst: false })
    .order("id", { ascending: true });
}

/** Hidrata `images` a partir do join `product_images` quando a coluna está vazia. */
export function hydrateImages<
  T extends { images?: string[] | null | undefined },
>(rows: T[]): T[] {
  for (const row of rows) {
    const inline = (
      row as unknown as { product_images?: Array<{ url: string }> | undefined }
    ).product_images;
    if (
      (!row.images || row.images.length === 0) &&
      Array.isArray(inline) &&
      inline.length > 0
    ) {
      row.images = inline.map((i) => i.url).filter(Boolean);
    }
  }
  return rows;
}
