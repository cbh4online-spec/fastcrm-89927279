import { sanitizeIlikeTerm } from "@/lib/contacts/searchFilter";
import { applySearchNormWords } from "@/lib/search/searchNorm";
import { calcMarginPct, getNetPrice } from "@/utils/productPricing";

/**
 * Regras da listagem de produtos com paginação no servidor.
 *
 * Todos os filtros que o PostgREST consegue exprimir (estado, tipo, categoria,
 * cobrança, loja, pesquisa, etiqueta e a maior parte dos filtros inteligentes)
 * são aplicados na própria consulta, antes de `.range()`, para que a contagem
 * exata e as páginas abranjam o catálogo inteiro do workspace.
 *
 * Os filtros inteligentes que dependem de cálculos (margem com IVA, SKU inválido,
 * "pendente de atualização") são avaliados sobre o índice leve do catálogo, que é
 * lido por inteiro em blocos (ver `fetchAllRows`).
 */

export type ProductSortBy = "name" | "base_price" | "updated_at";

export interface ProductListFilters {
  status?: string;
  productType?: string;
  category?: string;
  billingType?: string;
  storePublished?: boolean;
  search?: string;
  /** id do filtro da barra lateral: `smart_*` ou `tag_<nome>`. */
  activeFilterId?: string;
  sortBy?: ProductSortBy | string;
  sortDirection?: "asc" | "desc";
}

/** Filtros inteligentes que o servidor aplica diretamente. */
export const SERVER_SMART_FILTERS = new Set([
  "smart_recent",
  "smart_high_price",
  "smart_low_price",
  "smart_no_price",
  "smart_no_cost",
  "smart_no_image",
  "smart_no_sku",
  "smart_no_category",
  "smart_no_description",
]);

/** Filtros inteligentes calculados sobre o índice leve do catálogo. */
export const COMPUTED_SMART_FILTERS = new Set([
  "smart_invalid_sku",
  "smart_negative_margin",
  "smart_low_margin",
  "smart_pending_update",
]);

export function isComputedSmartFilter(id: string | undefined): boolean {
  return !!id && COMPUTED_SMART_FILTERS.has(id);
}

export function tagFromFilterId(id: string | undefined): string | null {
  return id?.startsWith("tag_") ? id.slice(4) : null;
}

/** Colunas do índice leve: o suficiente para resumo, indicadores e filtros calculados. */
export const PRODUCT_INDEX_COLUMNS =
  "id, name, sku, category, status, product_type, billing_type, base_price, direct_cost, tax_included, tax_rate_estimate_pct, images, updated_at, ai_commerce_gate_blocked, store_published, total_units, product_images(url)";

/** Colunas dos produtos selecionados (ações em massa, comparação, exportação da seleção). */
export const PRODUCT_SELECTION_COLUMNS =
  "id, workspace_id, name, sku, barcode, gtin, mpn, brand, manufacturer, model, category, subcategory, product_type, billing_type, billing_frequency, status, currency, base_price, direct_cost, operational_cost, tax_included, tax_rate_estimate_pct, images, primary_image_index, specifications, short_description, store_published, store_featured, ai_commerce_gate_blocked, created_at, updated_at, product_images(url)";

export interface ProductIndexRow {
  id: string;
  name: string;
  sku: string | null;
  category: string | null;
  status: string;
  product_type?: string;
  billing_type?: string;
  base_price: number | null;
  direct_cost: number | null;
  tax_included?: boolean | null;
  tax_rate_estimate_pct?: number | null;
  images: string[] | null;
  updated_at: string;
  ai_commerce_gate_blocked?: boolean | null;
  store_published?: boolean | null;
  total_units?: number | null;
  product_images?: Array<{ url: string }> | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyQuery = any;

/** Texto do `select` com o join obrigatório quando há filtro por etiqueta. */
export function withTagJoin(select: string, filters: ProductListFilters): string {
  return tagFromFilterId(filters.activeFilterId) ? `${select}, product_tags!inner(tag)` : select;
}

/**
 * Condições "ou" do filtro inteligente. Devolve grupos que têm de ser TODOS
 * verdadeiros (cada grupo é uma lista "ou").
 */
export function smartFilterOrGroups(id: string | undefined, now: Date = new Date()): {
  groups: string[];
  apply?: (q: AnyQuery) => AnyQuery;
} {
  switch (id) {
    case "smart_recent": {
      const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      return { groups: [], apply: (q) => q.gte("updated_at", since) };
    }
    case "smart_high_price":
      return { groups: [], apply: (q) => q.gt("base_price", 100) };
    case "smart_low_price":
      return { groups: ["base_price.is.null,base_price.lt.50"] };
    case "smart_no_price":
      return { groups: ["base_price.is.null,base_price.eq.0"] };
    case "smart_no_cost":
      return { groups: ["direct_cost.is.null,direct_cost.eq.0"] };
    case "smart_no_sku":
      return { groups: ["sku.is.null,sku.match.^[[:space:]]*$"] };
    case "smart_no_category":
      return { groups: ["category.is.null,category.match.^[[:space:]]*$"] };
    case "smart_no_description":
      return {
        groups: [
          "short_description.is.null,short_description.eq.",
          "commercial_description.is.null,commercial_description.eq.",
        ],
      };
    case "smart_no_image":
      // Sem imagens na coluna e sem linhas em product_images (filtro sobre o join).
      return {
        groups: ["images.is.null,images.eq.{}"],
        apply: (q) => q.is("product_images", null),
      };
    default:
      return { groups: [] };
  }
}

/** Combina vários grupos "ou" num único parâmetro `or` (o PostgREST só lê um). */
export function combineOrGroups(groups: string[]): string | null {
  const g = groups.filter(Boolean);
  if (g.length === 0) return null;
  if (g.length === 1) return g[0];
  return `and(${g.map((x) => `or(${x})`).join(",")})`;
}

/** Condição "ou" da pesquisa sem `search_norm`: nome, SKU, código de barras, GTIN, MPN e categoria. */
export function legacySearchOrGroup(search: string): string {
  const t = sanitizeIlikeTerm(search);
  return ["name", "sku", "barcode", "gtin", "mpn", "category"].map((c) => `${c}.ilike.%${t}%`).join(",");
}

export interface ApplyFiltersContext {
  workspaceId: string;
  /** Palavras de `search_norm` (ou null para o filtro antigo). */
  searchNormWords?: string[] | null;
  /** Ignorar o filtro inteligente/etiqueta (índice base). */
  baseOnly?: boolean;
  now?: Date;
}

/**
 * Aplica isolamento por workspace, filtros base, pesquisa, filtro inteligente
 * do servidor e etiqueta. NÃO aplica ordenação nem paginação.
 */
export function applyProductFilters(query: AnyQuery, filters: ProductListFilters, ctx: ApplyFiltersContext): AnyQuery {
  let q = query.eq("workspace_id", ctx.workspaceId);
  if (filters.status && filters.status !== "all") q = q.eq("status", filters.status);
  if (filters.productType && filters.productType !== "all") q = q.eq("product_type", filters.productType);
  if (filters.category && filters.category !== "all") q = q.eq("category", filters.category);
  if (filters.billingType && filters.billingType !== "all") q = q.eq("billing_type", filters.billingType);
  if (filters.storePublished !== undefined) q = q.eq("store_published", filters.storePublished);

  const orGroups: string[] = [];
  const search = filters.search?.trim();
  if (search) {
    if (ctx.searchNormWords && ctx.searchNormWords.length) q = applySearchNormWords(q, ctx.searchNormWords);
    else orGroups.push(legacySearchOrGroup(search));
  }

  if (!ctx.baseOnly) {
    const smart = smartFilterOrGroups(filters.activeFilterId, ctx.now);
    orGroups.push(...smart.groups);
    if (smart.apply) q = smart.apply(q);
    const tag = tagFromFilterId(filters.activeFilterId);
    if (tag) q = q.eq("product_tags.tag", tag);
  }

  const or = combineOrGroups(orGroups);
  if (or) q = q.or(or);
  return q;
}

export function normalizeSort(filters: ProductListFilters): { column: ProductSortBy; ascending: boolean } {
  const column: ProductSortBy =
    filters.sortBy === "name" || filters.sortBy === "base_price" ? filters.sortBy : "updated_at";
  return { column, ascending: filters.sortDirection === "asc" };
}

/** Ordenação estável: coluna pedida e depois `id`, para não haver repetidos nem saltos entre páginas. */
export function applyProductSort(query: AnyQuery, filters: ProductListFilters): AnyQuery {
  const { column, ascending } = normalizeSort(filters);
  return query.order(column, { ascending, nullsFirst: false }).order("id", { ascending: true });
}

/** A mesma ordenação, em memória, para os filtros calculados. */
export function compareProducts(filters: ProductListFilters) {
  const { column, ascending } = normalizeSort(filters);
  const dir = ascending ? 1 : -1;
  return (a: ProductIndexRow, b: ProductIndexRow): number => {
    const va = a[column];
    const vb = b[column];
    const aNull = va === null || va === undefined;
    const bNull = vb === null || vb === undefined;
    if (aNull !== bNull) return aNull ? 1 : -1; // nulls sempre no fim
    if (!aNull && !bNull && va !== vb) {
      if (column === "base_price") return (Number(va) - Number(vb)) * dir;
      return String(va).localeCompare(String(vb), "pt") * dir;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  };
}

export function hasAnyImage(p: Pick<ProductIndexRow, "images" | "product_images">): boolean {
  if (Array.isArray(p.images) && p.images.length > 0) return true;
  return Array.isArray(p.product_images) && p.product_images.length > 0;
}

export function isInvalidSku(sku: string | null | undefined): boolean {
  if (!sku) return false;
  if (/<[^>]+>/.test(sku)) return true;
  if (/^\d+[\s.,]*[a-zA-Zµ°]{1,5}$/.test(sku.trim())) return true;
  if (sku.split(/\s+/).length > 3) return true;
  if (/^(Impermeável|Ethernet|Iluminação|Compatible|Resolução|BaseT)/i.test(sku.trim())) return true;
  return false;
}

export interface PendingUpdateContext {
  canViewCostMargin: boolean;
  recentResearchIds?: Set<string> | null;
}

/** Regra única de "pendente de atualização" (mesma regra da listagem anterior). */
export function isPendingUpdate(p: ProductIndexRow, ctx: PendingUpdateContext): boolean {
  const net = getNetPrice(p);
  if (!p.base_price || p.base_price <= 0) return true;
  if (!hasAnyImage(p)) return true;
  if (!p.sku || p.sku.trim() === "") return true;
  if (p.ai_commerce_gate_blocked === true) return true;
  if (ctx.canViewCostMargin) {
    if (!p.direct_cost || p.direct_cost <= 0) return true;
    if (p.direct_cost && net > 0 && p.direct_cost > net) return true;
  }
  if (ctx.recentResearchIds && p.sku && p.sku.trim() !== "" && !ctx.recentResearchIds.has(p.id)) return true;
  return false;
}

/** Predicado dos filtros calculados (null quando o filtro não é calculado). */
export function computedSmartPredicate(
  id: string | undefined,
  ctx: PendingUpdateContext,
): ((p: ProductIndexRow) => boolean) | null {
  switch (id) {
    case "smart_invalid_sku":
      return (p) => isInvalidSku(p.sku);
    case "smart_negative_margin":
      return (p) => {
        const net = getNetPrice(p);
        return !!p.direct_cost && net > 0 && p.direct_cost > net;
      };
    case "smart_low_margin":
      return (p) => {
        const m = calcMarginPct(p);
        return m != null && m > 0 && m < 15;
      };
    case "smart_pending_update":
      return (p) => isPendingUpdate(p, ctx);
    default:
      return null;
  }
}

export interface ProductIndicators {
  total: number;
  noPrice: number;
  noCost: number;
  negativeMargin: number;
  lowMargin: number;
  noImage: number;
  pendingUpdate: number;
}

export function computeIndicators(rows: ProductIndexRow[], ctx: PendingUpdateContext, total?: number): ProductIndicators {
  let noPrice = 0, noCost = 0, negativeMargin = 0, lowMargin = 0, noImage = 0, pendingUpdate = 0;
  for (const p of rows) {
    if (!p.base_price || p.base_price === 0) noPrice++;
    if (!p.direct_cost || p.direct_cost === 0) noCost++;
    if (p.direct_cost && p.direct_cost > (p.base_price ?? 0)) negativeMargin++;
    if (p.base_price && p.direct_cost) {
      const m = ((p.base_price - p.direct_cost) / p.base_price) * 100;
      if (m > 0 && m < 15) lowMargin++;
    }
    if (!hasAnyImage(p)) noImage++;
    if (isPendingUpdate(p, ctx)) pendingUpdate++;
  }
  return { total: total ?? rows.length, noPrice, noCost, negativeMargin, lowMargin, noImage, pendingUpdate };
}

/** Hidrata `images` a partir do join `product_images` quando a coluna está vazia. */
export function hydrateImages<T extends { images?: string[] | null }>(rows: T[]): T[] {
  for (const row of rows) {
    const inline = (row as unknown as { product_images?: Array<{ url: string }> }).product_images;
    if ((!row.images || row.images.length === 0) && Array.isArray(inline) && inline.length > 0) {
      row.images = inline.map((i) => i.url).filter(Boolean);
    }
  }
  return rows;
}
