import { fetchAllRows, chunk } from "@/lib/supabase/fetchAllRows";
import { resolveSearchNormWords } from "@/lib/search/searchNorm";
import {
  PRODUCT_INDEX_COLUMNS,
  applyProductFilters,
  applyProductSort,
  compareProducts,
  computedSmartPredicate,
  hydrateImages,
  isComputedSmartFilter,
  withTagJoin,
  type PendingUpdateContext,
  type ProductIndexRow,
  type ProductListFilters,
} from "./productListQuery";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = any;

export const PRODUCT_PAGE_COLUMNS = "*, product_images(url)";

export interface ProductsPageResult<T> {
  rows: T[];
  /** Total real de produtos que correspondem aos filtros (todas as páginas). */
  total: number;
}

async function searchWords(client: AnyClient, search: string | undefined): Promise<string[] | null> {
  if (!search?.trim()) return null;
  return resolveSearchNormWords(client, "products", search);
}

/**
 * Índice leve de TODOS os produtos do workspace que cumprem os filtros base
 * (estado, tipo, categoria, cobrança, loja, pesquisa). Lido em blocos de 1.000.
 */
export async function fetchProductCatalogIndex(
  client: AnyClient,
  workspaceId: string,
  filters: ProductListFilters,
): Promise<ProductsPageResult<ProductIndexRow>> {
  const words = await searchWords(client, filters.search);
  const { rows, total } = await fetchAllRows<ProductIndexRow>((withCount) => {
    const q = client
      .from("products")
      .select(PRODUCT_INDEX_COLUMNS, withCount ? { count: "exact" } : undefined);
    return applyProductFilters(q, filters, { workspaceId, searchNormWords: words, baseOnly: true }).order("id", {
      ascending: true,
    });
  });
  return { rows: hydrateImages(rows), total };
}

/**
 * Uma página da listagem. Filtros, pesquisa e ordenação são aplicados antes de
 * `.range()`; o total vem de `count: "exact"`.
 *
 * Filtros calculados (margem, SKU inválido, pendente) usam o índice leve:
 * filtram e ordenam todos os produtos e só depois carregam os da página.
 */
export async function fetchProductsPage<T = Record<string, unknown>>(
  client: AnyClient,
  workspaceId: string,
  filters: ProductListFilters,
  page: number,
  pageSize: number,
  opts: { pending?: PendingUpdateContext; index?: ProductIndexRow[] } = {},
): Promise<ProductsPageResult<T>> {
  const safePage = Math.max(1, Math.floor(page) || 1);
  const size = Math.max(1, Math.floor(pageSize) || 25);
  const from = (safePage - 1) * size;
  const to = from + size - 1;

  if (isComputedSmartFilter(filters.activeFilterId)) {
    const index = opts.index ?? (await fetchProductCatalogIndex(client, workspaceId, filters)).rows;
    const ids = computedMatchingIds(index, filters, opts.pending ?? { canViewCostMargin: false });
    const pageIds = ids.slice(from, to + 1);
    const rows = await fetchProductsByIds<T>(client, workspaceId, pageIds, PRODUCT_PAGE_COLUMNS);
    return { rows: hydrateImages(rows as Array<T & { images?: string[] | null }>) as T[], total: ids.length };
  }

  const words = await searchWords(client, filters.search);
  const build = () =>
    applyProductSort(
      applyProductFilters(
        client.from("products").select(withTagJoin(PRODUCT_PAGE_COLUMNS, filters), { count: "exact" }),
        filters,
        { workspaceId, searchNormWords: words },
      ),
      filters,
    );

  const { data, error, count } = await build().range(from, to);
  if (error) {
    // Página para lá do fim (ex.: o catálogo encolheu): devolve só o total.
    if (error.code === "PGRST103") {
      const head = await applyProductFilters(
        client.from("products").select(withTagJoin("id", filters), { count: "exact", head: true }),
        filters,
        { workspaceId, searchNormWords: words },
      );
      if (head.error) throw head.error;
      return { rows: [], total: head.count ?? 0 };
    }
    throw error;
  }
  const rows = (data ?? []) as Array<T & { images?: string[] | null }>;
  return { rows: hydrateImages(rows) as T[], total: typeof count === "number" ? count : rows.length };
}

/** Ids (ordenados) dos produtos do índice que cumprem um filtro calculado. */
export function computedMatchingIds(
  index: ProductIndexRow[],
  filters: ProductListFilters,
  pending: PendingUpdateContext,
): string[] {
  const pred = computedSmartPredicate(filters.activeFilterId, pending);
  const list = pred ? index.filter(pred) : index.slice();
  list.sort(compareProducts(filters));
  return list.map((p) => p.id);
}

/**
 * Todos os ids que correspondem aos filtros ativos (para "Selecionar todos os N
 * resultados"), na mesma ordem da listagem e sem repetidos.
 */
export async function fetchMatchingProductIds(
  client: AnyClient,
  workspaceId: string,
  filters: ProductListFilters,
  opts: { pending?: PendingUpdateContext; index?: ProductIndexRow[] } = {},
): Promise<string[]> {
  if (isComputedSmartFilter(filters.activeFilterId)) {
    const index = opts.index ?? (await fetchProductCatalogIndex(client, workspaceId, filters)).rows;
    return computedMatchingIds(index, filters, opts.pending ?? { canViewCostMargin: false });
  }
  const words = await searchWords(client, filters.search);
  const { rows } = await fetchAllRows<{ id: string }>((withCount) =>
    applyProductSort(
      applyProductFilters(
        client.from("products").select(withTagJoin("id", filters), withCount ? { count: "exact" } : undefined),
        filters,
        { workspaceId, searchNormWords: words },
      ),
      filters,
    ),
  );
  return rows.map((r) => r.id);
}

/**
 * Lê produtos por id em blocos (URLs curtos), sempre limitado ao workspace,
 * e devolve-os pela ordem dos ids pedidos, sem repetidos.
 */
export async function fetchProductsByIds<T = Record<string, unknown>>(
  client: AnyClient,
  workspaceId: string,
  ids: string[],
  columns: string,
  chunkSize = 100,
): Promise<T[]> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return [];
  const parts = chunk(unique, chunkSize);
  const results = await Promise.all(
    parts.map((part) => client.from("products").select(columns).eq("workspace_id", workspaceId).in("id", part)),
  );
  const byId = new Map<string, T>();
  for (const r of results) {
    if (r.error) throw r.error;
    for (const row of (r.data ?? []) as Array<T & { id: string }>) byId.set(row.id, row);
  }
  return unique.map((id) => byId.get(id)).filter(Boolean) as T[];
}

/**
 * Atualiza produtos por id em blocos (evita URLs demasiado longos com milhares
 * de ids), sempre limitado ao workspace.
 */
export async function updateProductsByIds(
  client: AnyClient,
  workspaceId: string,
  ids: string[],
  patch: Record<string, unknown>,
  chunkSize = 200,
): Promise<number> {
  const unique = [...new Set(ids.filter(Boolean))];
  for (const part of chunk(unique, chunkSize)) {
    const { error } = await client.from("products").update(patch).eq("workspace_id", workspaceId).in("id", part);
    if (error) throw error;
  }
  return unique.length;
}

export interface ProductPickerOptions {
  search?: string;
  status?: string;
  category?: string;
  productType?: string;
  /** Máximo de resultados mostrados no seletor (o total real vem à parte). */
  limit?: number;
}

/** Código sem maiúsculas, espaços nem pontuação ("AJ-KEYPAD-W" → "ajkeypadw"). */
function compact(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Resultados de um seletor de produtos (faturas, propostas, POS, loja): pesquisa,
 * filtros e ordenação no servidor, em todo o catálogo do workspace, devolvendo
 * só os primeiros `limit` e o total real. O produto cujo SKU/código de barras/GTIN
 * é exatamente o termo aparece primeiro, mesmo que esteja para lá do registo 1.000.
 */
export async function fetchProductPickerResults<T extends { id: string } = { id: string } & Record<string, unknown>>(
  client: AnyClient,
  workspaceId: string,
  opts: ProductPickerOptions,
): Promise<ProductsPageResult<T>> {
  const limit = Math.max(1, Math.min(opts.limit ?? 50, 200));
  const filters: ProductListFilters = {
    status: opts.status ?? "active",
    category: opts.category,
    productType: opts.productType,
    search: opts.search?.trim() || undefined,
    sortBy: "name",
    sortDirection: "asc",
  };
  const words = await searchWords(client, filters.search);
  const mainQ = applyProductSort(
    applyProductFilters(client.from("products").select(PRODUCT_PAGE_COLUMNS, { count: "exact" }), filters, {
      workspaceId,
      searchNormWords: words,
    }),
    filters,
  ).range(0, limit - 1);

  const term = filters.search ?? "";
  const wantExact = compact(term).length >= 3 && !/[,()]/.test(term);
  const exactQ = wantExact
    ? applyProductFilters(
        client.from("products").select(PRODUCT_PAGE_COLUMNS),
        { status: filters.status, category: filters.category, productType: filters.productType },
        { workspaceId },
      )
        .or(`sku.ilike.${term.replace(/[\\%_]/g, (m: string) => `\\${m}`)},barcode.eq.${term},gtin.eq.${term}`)
        .order("id", { ascending: true })
        .range(0, 4)
    : null;

  const [main, exact] = await Promise.all([mainQ, exactQ]);
  if (main.error) throw main.error;
  const rows = (main.data ?? []) as T[];
  const exactRows = exact && !exact.error ? ((exact.data ?? []) as T[]) : [];
  const seen = new Set<string>();
  const merged: T[] = [];
  for (const r of [...exactRows, ...rows]) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    merged.push(r);
  }
  const total = typeof main.count === "number" ? main.count : rows.length;
  return {
    rows: hydrateImages(merged as Array<T & { images?: string[] | null }>) as T[],
    // Um código exato que a pesquisa por palavras não encontrou também conta.
    total: total + exactRows.filter((r) => !rows.some((x) => x.id === r.id)).length,
  };
}
