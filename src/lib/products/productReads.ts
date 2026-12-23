import { resolveSearchNormWords } from "@/lib/search/searchNorm";
import { fetchAllRows } from "@/lib/supabase/fetchAllRows";
import {
  applyProductFilters,
  applyProductSort,
  hydrateImages,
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
 * Todos os produtos do workspace que cumprem os filtros, lidos em blocos com
 * `.range()` (a API corta cada resposta em 1.000 linhas), com ordenação
 * estável (coluna + id) e sem repetidos. Usado por `useProducts`.
 */
export async function fetchAllProducts<T extends { id: string; images?: string[] | null | undefined }>(
  client: AnyClient,
  workspaceId: string,
  filters: ProductListFilters,
): Promise<T[]> {
  const words = await searchWords(client, filters.search);
  const { rows } = await fetchAllRows<T>((withCount) =>
    applyProductSort(
      applyProductFilters(
        client.from("products").select(PRODUCT_PAGE_COLUMNS, withCount ? { count: "exact" } : undefined),
        filters,
        { workspaceId, searchNormWords: words },
      ),
      filters,
    ),
  );
  return hydrateImages(rows);
}

export interface ProductPickerOptions {
  search?: string | undefined;
  status?: string | undefined;
  category?: string | undefined;
  productType?: string | undefined;
  /** Máximo de resultados mostrados no seletor (o total real vem à parte). */
  limit?: number | undefined;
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
    rows: hydrateImages(merged as Array<T & { images?: string[] | null | undefined }>) as T[],
    // Um código exato que a pesquisa por palavras não encontrou também conta.
    total: total + exactRows.filter((r) => !rows.some((x) => x.id === r.id)).length,
  };
}
