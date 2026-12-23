import { publicStoreProducts } from "@/lib/store/publicStoreProducts";
import { formatStoreTitle } from "@/lib/store/displayTitle";
import { findStoreProductIdsByTag } from "@/hooks/store/useStoreProductTags";
import {
  sortRecommended,
  type RankableProduct,
} from "@/lib/store/recommendedRank";
import { useMemo } from "react";
import {
  useQuery,
  useInfiniteQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows, chunk } from "@/lib/supabase/fetchAllRows";
import {
  descendantIds,
  countByVisibleRoot,
  countByCategoryWithAncestors,
  visibleChildren,
  visibleRoots,
  visibleCategoryIds,
  type CategoryNode,
} from "@/lib/store/categoryTree";
import { storeCategorySlugs } from "@/lib/store/storeCategoryPath";
import { groupBrandFacets, type BrandFacet } from "@/lib/store/brandFacets";
import {
  HOME_LIST_CANDIDATES,
  HOME_LIST_SIZE,
  activePromotions,
  bestSellerIds,
  isListable,
  orderByIds,
} from "@/lib/store/templates/homeProductLists";
import {
  attributeFiltersKey,
  attributeSourceKeys,
  prepareFacetRows,
  type FacetCountRow,
  hasAttributeFilters,
  matchesAttributeFilters,
  type AttributeFacet,
  type AttributeFilters,
} from "@/lib/store/attributeFacets";
import {
  buildStorefrontProductSearchFilter,
  getMatchingProductReference,
  normalizeStorefrontSearchTerm,
} from "@/lib/store/productSearch";

export interface StoreProduct {
  id: string;
  /** products.metadata->store_options (listas leves): escolhas Material/Tecido/Tamanho. */
  store_options?: unknown;
  /** products.metadata->store_availability: Em stock / Por encomenda / Indisponível e prazo. */
  store_availability?: unknown;
  stock_reserved?: number | null | undefined;
  brand?: string | null | undefined;
  /** Conteúdo da ficha, só na página do produto (ver resolveStoreProductContent). */
  main_benefits?: string[] | null | undefined;
  features?: string[] | null | undefined;
  target_audience?: string | null | undefined;
  problem_solved?: string | null | undefined;
  use_cases?: string[] | null | undefined;
  /** Slug público usado no URL da loja (SEO). */
  store_slug?: string | null | undefined;
  workspace_id: string;
  name: string;
  product_type: string;
  category: string | null;
  base_price: number;
  currency: string;
  billing_type: string;
  short_description: string | null;
  commercial_description: string | null;
  images: string[];
  primary_image_index: number | null;
  benefits: string[] | null;
  sku: string | null;
  barcode?: string | null | undefined;
  saft_product_code?: string | null | undefined;
  matched_reference?: string | null | undefined;
  stock_status: string | null;
  stock_quantity: number | null;
  track_stock: boolean | null;
  store_featured: boolean | null;
  created_at?: string | undefined;
  store_sort_order: number | null;
  store_category_id: string | null;
  specifications: Record<string, string> | null;
  demo_video_url: string | null;
  /** Conteúdo da embalagem (só na ficha do produto). */
  package_contents?: string[] | null | undefined;
  price_on_request?: boolean | undefined;
  // Promotion fields (Omnibus Directive)
  compare_at_price?: number | null | undefined;
  promo_start_at?: string | null | undefined;
  promo_end_at?: string | null | undefined;
  promo_label?: string | null | undefined;
  lowest_price_30d?: number | null | undefined;
}

export interface StoreCategory {
  id: string;
  workspace_id: string;
  name: string;
  slug: string | null;
  description: string | null;
  position: number;
  is_active: boolean;
  image_url: string | null;
  color: string | null;
  icon: string | null;
  store_visible: boolean;
  product_count?: number | undefined;
  parent_id?: string | null | undefined;
  /** Subcategorias visíveis com produtos (contagem inclui as de baixo). */
  children?: StoreCategory[] | undefined;
}

interface UseStoreProductsOptions {
  workspaceId?: string | undefined;
  categoryId?: string | undefined;
  category?: string | undefined;
  search?: string | undefined;
  featured?: boolean | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  sortBy?: "price_asc" | "price_desc" | "name" | "newest" | undefined;
  /** Máximo de produtos (ex.: faixas de produtos dos templates). */
  limit?: number | undefined;
}

type VariantSearchMatch = { product_id: string; sku: string | null };

/**
 * Pesquisa da loja: cada palavra tem de aparecer no nome, marca, categoria, SKU, código de barras,
 * descrição curta, etiquetas ou SKU de variante, em qualquer ordem, sem distinguir acentos nem
 * singular/plural, com os sinónimos da loja e correção de erros de escrita (só sem resultados).
 * Devolve os IDs por relevância (SKU exato primeiro). `null` = pesquisa indisponível, e a
 * loja volta ao filtro por frase inteira em vez de ficar sem resultados.
 */
async function searchStoreProductIds(
  workspaceId: string | undefined,
  term: string,
  limit: number | null = null,
): Promise<string[] | null> {
  if (!workspaceId || !term) return null;
  try {
    const { rows: data } = await fetchAllRows<{ product_id: string }>(
      (withCount) =>
        (supabase as any).rpc(
          "search_public_store_products",
          {
            p_workspace_id: workspaceId,
            p_term: term,
            p_limit: limit,
          },
          withCount ? { count: "exact" } : undefined,
        ),
      { key: (row) => row.product_id, tail: false },
    );
    return (data as Array<{ product_id?: unknown }>)
      .map((row) => row.product_id)
      .filter((id): id is string => typeof id === "string");
  } catch {
    return null;
  }
}

/** IDs e referências de variantes da pesquisa, pedidos em paralelo. */
function readStoreSearch(
  workspaceId: string | undefined,
  term: string,
  limit: number | null = null,
) {
  return Promise.all([
    searchStoreProductIds(workspaceId, term, limit),
    findVariantReferences(workspaceId, term),
  ]);
}

function sortBySearchRank<T extends { id: string }>(
  rows: T[],
  rankedIds: string[],
): T[] {
  const position = new Map(rankedIds.map((id, index) => [id, index]));
  return [...rows].sort(
    (a, b) =>
      (position.get(a.id) ?? Infinity) - (position.get(b.id) ?? Infinity),
  );
}

async function findVariantReferences(
  workspaceId: string | undefined,
  search?: string,
): Promise<VariantSearchMatch[]> {
  const normalizedSearch = normalizeStorefrontSearchTerm(search);
  if (!workspaceId || !normalizedSearch) return [];

  const { data, error } = await supabase
    .from("product_variants")
    .select("product_id, sku")
    .eq("workspace_id", workspaceId)
    .eq("is_active", true)
    .ilike("sku", `%${normalizedSearch}%`)
    .limit(100);

  if (error) throw error;
  return (data || []) as VariantSearchMatch[];
}

function addMatchedReferences(
  products: StoreProduct[],
  search: string | undefined,
  variants: VariantSearchMatch[],
) {
  const variantByProduct = new Map(
    variants.map((variant) => [variant.product_id, variant.sku]),
  );
  return products.map((product) => ({
    ...product,
    matched_reference: search
      ? getMatchingProductReference(
          product,
          search,
          variantByProduct.get(product.id),
        )
      : null,
  }));
}

type PublicCategoryRow = CategoryNode & {
  slug: string | null;
  description: string | null;
  position: number | null;
  image_url: string | null;
  color: string | null;
  icon: string | null;
};

/** Árvore pública (RPC sem campos de custo/admin), limitada ao workspace. */
const TREE_TTL_MS = 5 * 60 * 1000;
const treeCache = new Map<
  string,
  { at: number; promise: Promise<PublicCategoryRow[]> }
>();
async function fetchPublicCategoryTree(
  workspaceId: string,
): Promise<PublicCategoryRow[]> {
  // Partilha a mesma leitura entre menu, filtros e cada página do catálogo
  // (antes: 1 chamada por consulta). Erros não ficam em cache.
  const hit = treeCache.get(workspaceId);
  if (hit && Date.now() - hit.at < TREE_TTL_MS) return hit.promise;
  const promise = (async () => {
    const { data, error } = await (supabase as any).rpc(
      "get_public_store_category_tree",
      { p_workspace_id: workspaceId },
    );
    if (error) throw error;
    return ((data || []) as PublicCategoryRow[]).filter(
      (c) => c.workspace_id === workspaceId,
    );
  })();
  treeCache.set(workspaceId, { at: Date.now(), promise });
  promise.catch(() => treeCache.delete(workspaceId));
  return promise;
}

/** IDs a filtrar: categoria pedida + descendentes (raiz inclui filhos; filho oculto só o seu ramo). */
async function resolveCategoryFilterIds(
  workspaceId: string,
  categoryId: string,
): Promise<string[]> {
  const tree = await fetchPublicCategoryTree(workspaceId);
  if (!tree.some((c) => c.id === categoryId)) return [categoryId];
  return descendantIds(tree, categoryId);
}

// Tipado como string: o caminho JSON (metadata->store_options) torna a inferência do cliente demasiado profunda.
const STORE_LIST_SELECT: string =
  "id, store_slug, name, product_type, category, base_price, tax_included, tax_rate_estimate_pct, currency, billing_type, short_description, commercial_description, images, primary_image_index, benefits, sku, barcode, saft_product_code, stock_status, stock_quantity, stock_reserved, track_stock, store_featured, store_sort_order, store_category_id, specifications, demo_video_url, created_at, workspace_id, product_condition, price_on_request, compare_at_price, promo_start_at, promo_end_at, promo_label, lowest_price_30d, store_options:metadata->store_options, store_availability:metadata->store_availability";

export function useStoreProducts({
  workspaceId,
  categoryId,
  category,
  search,
  featured,
  minPrice,
  maxPrice,
  sortBy,
  limit,
}: UseStoreProductsOptions) {
  return useQuery({
    queryKey: [
      "store-products",
      workspaceId,
      categoryId,
      category,
      search,
      featured,
      minPrice,
      maxPrice,
      sortBy,
      limit,
    ],
    queryFn: async () => {
      const normalizedSearch = normalizeStorefrontSearchTerm(search);
      // Sem outros filtros, os primeiros resultados chegam: o servidor já os devolve por relevância.
      const onlySearch =
        !categoryId &&
        !category &&
        !featured &&
        minPrice === undefined &&
        maxPrice === undefined &&
        !sortBy;
      const [rankedIds, variantMatches] = await readStoreSearch(
        workspaceId,
        normalizedSearch,
        onlySearch && limit ? limit : null,
      );
      if (rankedIds && rankedIds.length === 0) return [];
      const tagMatchIds = rankedIds
        ? []
        : await findStoreProductIdsByTag(workspaceId, normalizedSearch);
      // Com pesquisa e sem ordenação escolhida, a ordem é a relevância (SKU exato primeiro).
      const byRelevance = !!rankedIds && !sortBy;
      const categoryIds = categoryId
        ? await resolveCategoryFilterIds(workspaceId!, categoryId)
        : null;
      const buildQuery = (ids: string[] | null, withCount = false) => {
        let query = publicStoreProducts()
          .select(STORE_LIST_SELECT, withCount ? { count: "exact" } : undefined)
          .eq("workspace_id", workspaceId!)
          .eq("store_published", true)
          .eq("ai_commerce_gate_blocked", false)
          .eq("status", "active");

        if (categoryIds) {
          query = query.in("store_category_id", categoryIds);
        } else if (category) {
          query = query.eq("category", category);
        }

        if (ids) {
          query = query.in("id", ids);
        } else if (normalizedSearch) {
          query = query.or(
            buildStorefrontProductSearchFilter(normalizedSearch, [
              ...new Set([
                ...variantMatches.map((match) => match.product_id),
                ...tagMatchIds,
              ]),
            ]),
          );
        }

        if (featured) {
          query = query.eq("store_featured", true);
        }

        if (minPrice !== undefined) {
          query = query.gte("base_price", minPrice);
        }
        if (maxPrice !== undefined) {
          query = query.lte("base_price", maxPrice);
        }

        // Sorting
        if (sortBy === "price_asc") {
          query = query.order("base_price", { ascending: true });
        } else if (sortBy === "price_desc") {
          query = query.order("base_price", { ascending: false });
        } else if (sortBy === "newest") {
          query = query.order("created_at", { ascending: false });
        } else {
          query = query
            .order("store_sort_order", { ascending: true })
            .order("name", { ascending: true });
        }

        return query.order("id", { ascending: true });
      };
      let rows: StoreProduct[] = [];
      // Sugestões (com `limit`): os mais relevantes vêm primeiro, por isso basta ler até os ter.
      const stopAt = byRelevance && limit ? limit : Infinity;
      const blockSize = stopAt === Infinity ? 100 : Math.max(limit! * 2, 20);
      for (const ids of rankedIds ? chunk(rankedIds, blockSize) : [null]) {
        if (rows.length >= stopAt) break;
        const result = await fetchAllRows<StoreProduct>(
          (withCount) => buildQuery(ids, withCount),
          { tail: !ids },
        );
        rows.push(...result.rows);
      }
      if (byRelevance) {
        rows = sortBySearchRank(rows, rankedIds);
      } else if (rankedIds) {
        rows.sort((a, b) => {
          const delta =
            sortBy === "price_asc"
              ? a.base_price - b.base_price
              : sortBy === "price_desc"
                ? b.base_price - a.base_price
                : sortBy === "newest"
                  ? (b.created_at ?? "").localeCompare(a.created_at ?? "")
                  : (a.store_sort_order ?? Infinity) -
                    (b.store_sort_order ?? Infinity);
          return (
            (Number.isNaN(delta) ? 0 : delta) ||
            a.name.localeCompare(b.name) ||
            a.id.localeCompare(b.id)
          );
        });
      }
      if (limit) rows = rows.slice(0, limit);
      return withDisplayTitles(
        addMatchedReferences(rows, normalizedSearch, variantMatches),
      );
    },
    enabled: !!workspaceId,
  });
}

const PAGE_SIZE = 12;

function withDisplayTitles<T extends { name?: string | null | undefined }>(
  list: T[],
): T[] {
  return list.map((p) => ({ ...p, name: formatStoreTitle(p.name) }));
}

export interface InfiniteStoreProductsOptions extends UseStoreProductsOptions {
  brands?: string[] | undefined;
  /** Filtros por característica (Cor, Resolução…), aplicados ao índice completo. */
  attributes?: AttributeFilters | undefined;
  /** Posição do primeiro produto a carregar (página da lista no endereço). Múltiplo de 12. */
  startAt?: number | undefined;
}

const FULL_SELECT =
  "id, store_slug, name, product_type, category, base_price, tax_included, tax_rate_estimate_pct, currency, billing_type, short_description, commercial_description, images, primary_image_index, benefits, sku, barcode, saft_product_code, stock_status, stock_quantity, stock_reserved, track_stock, store_featured, store_sort_order, store_category_id, specifications, demo_video_url, created_at, workspace_id, product_condition, price_on_request, compare_at_price, promo_start_at, promo_end_at, promo_label, lowest_price_30d, brand, store_options:metadata->store_options, store_availability:metadata->store_availability";

/** Linha leve do índice do catálogo: ordenação, categorias e marcas. */
type CatalogueIndexRow = RankableProduct & {
  store_category_id: string | null;
  brand: string | null;
  workspace_id: string;
  /** Só pedidas com filtros por característica. */
  specifications?: unknown;
};

const CATALOGUE_INDEX_SELECT =
  "id, name, base_price, created_at, store_sort_order, store_featured, stock_status, store_category_id, brand, workspace_id";
const CATALOGUE_INDEX_STALE_MS = 5 * 60 * 1000;

/** Produtos que a loja pode mostrar, sem mais nenhum filtro. */
const publishedProducts = (
  workspaceId: string,
  select: string,
  withCount = false,
) =>
  publicStoreProducts()
    .select(select, withCount ? { count: "exact" } : undefined)
    .eq("workspace_id", workspaceId)
    .eq("store_published", true)
    .eq("ai_commerce_gate_blocked", false)
    .eq("status", "active");

/**
 * Índice de todo o catálogo, sem filtros. É a leitura mais pesada da loja (blocos de 1.000 linhas):
 * fica em cache e serve a página inicial, cada página seguinte, o menu e as marcas.
 */
const catalogueIndexQuery = (workspaceId: string) => ({
  queryKey: ["store-catalogue-index", workspaceId] as const,
  staleTime: CATALOGUE_INDEX_STALE_MS,
  queryFn: async (): Promise<CatalogueIndexRow[]> => {
    const { rows } = await fetchAllRows<CatalogueIndexRow>((withCount) =>
      publishedProducts(workspaceId, CATALOGUE_INDEX_SELECT, withCount)
        .order("name", { ascending: true })
        .order("id", { ascending: true }),
    );
    return rows;
  },
});

/** O mesmo índice com filtros: também fica em cache, para as páginas seguintes não o relerem. */
function readFilteredIndex(
  queryClient: QueryClient,
  filters: readonly unknown[],
  read: () => Promise<CatalogueIndexRow[]>,
) {
  return queryClient.fetchQuery({
    queryKey: ["store-catalogue-index-filtered", ...filters],
    staleTime: CATALOGUE_INDEX_STALE_MS,
    queryFn: read,
  });
}

/**
 * Catálogo paginado. Constrói primeiro um índice leve de TODO o catálogo que
 * corresponde aos filtros (para contagem real e ordenação "Recomendados") e
 * depois carrega os detalhes apenas da página pedida.
 */
export function useInfiniteStoreProducts({
  workspaceId,
  categoryId,
  category,
  search,
  featured,
  minPrice,
  maxPrice,
  sortBy,
  brands,
  attributes,
  startAt = 0,
}: InfiniteStoreProductsOptions) {
  const firstPage = Math.floor(startAt / PAGE_SIZE);
  const queryClient = useQueryClient();
  const withAttributes = hasAttributeFilters(attributes);
  const filterKey = [
    workspaceId,
    categoryId,
    category,
    search,
    featured,
    minPrice,
    maxPrice,
    sortBy,
    brands?.join("|") || "",
  ];
  return useInfiniteQuery({
    queryKey: [
      "store-products-infinite",
      ...filterKey,
      attributeFiltersKey(attributes),
      firstPage,
    ],
    queryFn: async ({ pageParam }) => {
      const normalizedSearch = normalizeStorefrontSearchTerm(search);
      // Em cache: as páginas seguintes, os filtros e a ordenação não repetem a pesquisa.
      const [rankedIds, variantMatches] = normalizedSearch
        ? await queryClient.fetchQuery({
            queryKey: ["store-search", workspaceId, normalizedSearch],
            // Uma falha (null) não fica em cache.
            staleTime: (query) =>
              query.state.data?.[0] ? CATALOGUE_INDEX_STALE_MS : 0,
            queryFn: () => readStoreSearch(workspaceId, normalizedSearch),
          })
        : ([null, []] as [string[] | null, VariantSearchMatch[]]);
      // Etiquetas: só no filtro antigo (a pesquisa nova já as inclui).
      const tagMatchIds = rankedIds
        ? []
        : await findStoreProductIdsByTag(workspaceId, normalizedSearch);
      const categoryIds = categoryId
        ? await resolveCategoryFilterIds(workspaceId!, categoryId)
        : null;
      const base = (select: string, withCount = false) => {
        let q = publishedProducts(workspaceId!, select, withCount);
        if (categoryIds) q = q.in("store_category_id", categoryIds);
        else if (category) q = q.eq("category", category);
        if (!rankedIds && normalizedSearch)
          q = q.or(
            buildStorefrontProductSearchFilter(normalizedSearch, [
              ...new Set([
                ...variantMatches.map((m) => m.product_id),
                ...tagMatchIds,
              ]),
            ]),
          );
        if (featured) q = q.eq("store_featured", true);
        if (minPrice !== undefined) q = q.gte("base_price", minPrice);
        if (maxPrice !== undefined) q = q.lte("base_price", maxPrice);
        if (brands?.length) q = q.in("brand", brands);
        return q;
      };

      // Índice de TODO o catálogo filtrado, lido em blocos de 1.000 (a API corta cada resposta
      // em 1.000 linhas), com ordenação estável (coluna + id) para não haver repetidos.
      const readIndex = async () => {
        const { rows } = await fetchAllRows<CatalogueIndexRow>((withCount) => {
          // Com filtros por característica, o índice traz também as especificações (só para filtrar).
          let index = base(
            `${CATALOGUE_INDEX_SELECT}${withAttributes ? ", specifications" : ""}`,
            withCount,
          );
          if (sortBy === "price_asc")
            index = index.order("base_price", { ascending: true });
          else if (sortBy === "price_desc")
            index = index.order("base_price", { ascending: false });
          else if (sortBy === "newest")
            index = index.order("created_at", { ascending: false });
          else index = index.order("name", { ascending: true });
          return index.order("id", { ascending: true });
        });
        return rows;
      };
      // Com a pesquisa por palavras, os resultados são escolhidos mais abaixo, sobre o índice completo.
      const unfiltered =
        !categoryIds &&
        !category &&
        (!normalizedSearch || !!rankedIds) &&
        !featured &&
        minPrice === undefined &&
        maxPrice === undefined &&
        !brands?.length &&
        !withAttributes &&
        (!sortBy || sortBy === "name");
      // Só pesquisa, por relevância: os IDs do servidor já são a lista completa e ordenada.
      const searchOnly = unfiltered && !!rankedIds && !sortBy;
      const idx = searchOnly
        ? []
        : unfiltered
          ? await queryClient.fetchQuery(catalogueIndexQuery(workspaceId!))
          : await readFilteredIndex(
              queryClient,
              [...filterKey, withAttributes, !!rankedIds],
              readIndex,
            );
      const matchingIds = rankedIds ? new Set(rankedIds) : null;
      let ordered = matchingIds
        ? idx.filter((p) => matchingIds.has(p.id))
        : idx;
      if (withAttributes) {
        ordered = ordered.filter((p) =>
          matchesAttributeFilters(p.specifications, attributes),
        );
      }
      // Com pesquisa, a ordem por omissão é a relevância; sem pesquisa, «Recomendados».
      if (!sortBy)
        ordered = rankedIds
          ? sortBySearchRank(ordered, rankedIds)
          : sortRecommended(ordered);

      const orderedIds = searchOnly ? rankedIds : ordered.map((p) => p.id);

      const from = pageParam * PAGE_SIZE;
      const pageIds = orderedIds.slice(from, from + PAGE_SIZE);
      let items: StoreProduct[] = [];
      if (pageIds.length) {
        const { data, error } = await base(FULL_SELECT).in("id", pageIds);
        if (error) throw error;
        const byId = new Map(
          ((data || []) as unknown as StoreProduct[]).map((p) => [p.id, p]),
        );
        items = pageIds
          .map((id) => byId.get(id))
          .filter(Boolean) as StoreProduct[];
      }
      return {
        items: withDisplayTitles(
          addMatchedReferences(items, normalizedSearch, variantMatches),
        ),
        total: orderedIds.length,
        hasMore: from + PAGE_SIZE < orderedIds.length,
      };
    },
    initialPageParam: firstPage,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasMore ? firstPage + allPages.length : undefined,
    enabled: !!workspaceId,
  });
}

/**
 * Linhas leves partilhadas (categoria + marca) de todo o catálogo público.
 * Usa o índice do catálogo: a mesma leitura alimenta a lista, o menu de categorias e as marcas.
 */
type FacetRow = {
  store_category_id: string | null;
  brand: string | null;
  workspace_id: string;
};
function useStoreFacetRows<T>(
  workspaceId: string | undefined,
  select: (rows: FacetRow[]) => T,
) {
  return useQuery({
    ...catalogueIndexQuery(workspaceId ?? ""),
    enabled: !!workspaceId,
    select,
  });
}

/** Marcas do catálogo publicado, com grafias da mesma marca juntas («AJAX» = «Ajax»). */
export function brandFacetsFromRows(rows: FacetRow[]): BrandFacet[] {
  return groupBrandFacets(rows);
}

/**
 * Marcas reais (coluna brand) com contagem. Com categoria escolhida, conta só os
 * produtos dessa categoria e das subcategorias, para não oferecer marcas sem resultados.
 */
export function useStoreBrandFacets(workspaceId?: string, categoryId?: string) {
  const treeQ = useQuery({
    queryKey: ["store-category-tree-rpc", workspaceId],
    queryFn: () => fetchPublicCategoryTree(workspaceId!),
    enabled: !!workspaceId && !!categoryId,
    staleTime: 5 * 60 * 1000,
  });
  const rowsQ = useStoreFacetRows(workspaceId, (rows) => rows);
  const data = useMemo(() => {
    if (!rowsQ.data) return undefined;
    if (!categoryId) return brandFacetsFromRows(rowsQ.data);
    if (!treeQ.data) return undefined;
    const ids = new Set(
      treeQ.data.some((c) => c.id === categoryId)
        ? descendantIds(treeQ.data, categoryId)
        : [categoryId],
    );
    return brandFacetsFromRows(
      rowsQ.data.filter(
        (r) => r.store_category_id && ids.has(r.store_category_id),
      ),
    );
  }, [rowsQ.data, treeQ.data, categoryId]);
  return {
    data,
    isLoading: rowsQ.isLoading || (!!categoryId && treeQ.isLoading),
  };
}

/** Acima disto (produtos na categoria) não se leem as características: pede-se uma subcategoria. */
export const ATTRIBUTE_FACETS_MAX_PRODUCTS = 5000;
/** Limite da leitura antiga (especificações completas), usada só se a leitura leve falhar. */
const ATTRIBUTE_FACETS_FALLBACK_MAX_PRODUCTS = 1000;

/**
 * Filtros por característica da categoria escolhida (Cor, Resolução, Lente…),
 * calculados a partir das especificações públicas dos produtos dessa categoria.
 * Lê pela função `get_public_store_product_attributes`, que devolve só as chaves usadas
 * nos filtros (em blocos de 1.000 linhas), até ATTRIBUTE_FACETS_MAX_PRODUCTS produtos.
 */
export interface StoreAttributeFacetData {
  /**
   * Especificações reduzidas (só as chaves dos filtros) de cada produto da categoria,
   * para montar as características com o tipo de filtro escolhido pela loja
   * (`buildAttributeFacets(source, modes)`) sem voltar a pedir ao servidor.
   */
  source: { specifications?: unknown }[];
  /** Linhas leves (características, marca, preço) para recalcular contagens no browser. */
  rows: FacetCountRow[];
}

export function useStoreAttributeFacets(
  workspaceId: string | undefined,
  categoryId: string | undefined,
  productCount: number | undefined,
) {
  const enabled =
    !!workspaceId &&
    !!categoryId &&
    productCount !== undefined &&
    productCount > 0 &&
    productCount <= ATTRIBUTE_FACETS_MAX_PRODUCTS;
  return useQuery<StoreAttributeFacetData>({
    queryKey: ["store-attribute-facets", workspaceId, categoryId],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const ids = await resolveCategoryFilterIds(workspaceId!, categoryId!);
      const { keys, specKeys } = attributeSourceKeys();
      try {
        const { rows } = await fetchAllRows<{
          id: string;
          brand: string | null;
          base_price: number | null;
          attrs: unknown;
        }>((withCount) =>
          supabase.rpc(
            "get_public_store_product_attributes",
            {
              p_workspace_id: workspaceId!,
              p_category_ids: ids,
              p_keys: keys,
              p_spec_keys: specKeys,
            },
            withCount ? { count: "exact" } : undefined,
          ),
        );
        // `attrs` tem o formato de `specifications`, só com as chaves pedidas.
        const light = rows.map((r) => ({
          specifications: r.attrs,
          brand: r.brand,
          base_price: r.base_price,
        }));
        return { source: light, rows: prepareFacetRows(light) };
      } catch (error) {
        // Função indisponível (ex.: base de dados ainda sem ela): leitura antiga, só em categorias pequenas.
        if ((productCount ?? 0) > ATTRIBUTE_FACETS_FALLBACK_MAX_PRODUCTS)
          throw error;
        const { rows } = await fetchAllRows<{
          id: string;
          specifications: unknown;
          brand: string | null;
          base_price: number | null;
        }>((withCount) =>
          publicStoreProducts()
            .select(
              "id, specifications, brand, base_price",
              withCount ? { count: "exact" } : undefined,
            )
            .eq("workspace_id", workspaceId!)
            .eq("store_published", true)
            .eq("ai_commerce_gate_blocked", false)
            .eq("status", "active")
            .in("store_category_id", ids)
            .order("id", { ascending: true }),
        );
        return { source: rows, rows: prepareFacetRows(rows) };
      }
    },
  });
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STORE_PRODUCT_COLUMNS =
  "id, store_slug, name, product_type, category, base_price, tax_included, tax_rate_estimate_pct, currency, billing_type, short_description, commercial_description, images, primary_image_index, benefits, sku, stock_status, stock_quantity, stock_reserved, track_stock, store_featured, store_sort_order, store_category_id, specifications, demo_video_url, workspace_id, created_at, product_condition, price_on_request, compare_at_price, promo_start_at, promo_end_at, promo_label, lowest_price_30d, metadata, seo_title, seo_description, schema_type, canonical_url, package_contents, brand, mpn, gtin, barcode, main_benefits, features, target_audience, problem_solved, use_cases";

/** Endereço atual de um produto a partir de um endereço anterior; null quando não há. */
async function currentStoreSlug(
  workspaceId: string,
  slug: string,
): Promise<string | null> {
  const { data, error } = await (supabase as any).rpc(
    "resolve_product_store_slug",
    { p_workspace_id: workspaceId, p_slug: slug },
  );
  return !error && typeof data === "string" && data ? data : null;
}

/** Aceita o UUID do produto (legado), o slug público (store_slug) ou um slug anterior. */
export function useStoreProduct(
  productIdOrSlug: string | undefined,
  workspaceId?: string,
) {
  return useQuery({
    queryKey: ["store-product", productIdOrSlug, workspaceId || ""],
    queryFn: async () => {
      if (!productIdOrSlug || !workspaceId) return null;

      const lookup = () =>
        publicStoreProducts()
          .select(STORE_PRODUCT_COLUMNS)
          .eq("store_published", true)
          .eq("ai_commerce_gate_blocked", false)
          .eq("status", "active")
          .eq("workspace_id", workspaceId);
      const display = (row: unknown) =>
        withDisplayTitles([row as any])[0] as StoreProduct & {
          workspace_id: string;
        };

      const isId = UUID_RE.test(productIdOrSlug);
      const { data, error } = await lookup()
        .eq(isId ? "id" : "store_slug", productIdOrSlug)
        .maybeSingle();
      if (error) throw error;
      if (data) return display(data);
      if (isId) return null;

      const current = await currentStoreSlug(workspaceId, productIdOrSlug);
      if (current) {
        const { data: moved, error: movedError } = await lookup()
          .eq("store_slug", current)
          .maybeSingle();
        if (movedError) throw movedError;
        if (moved) return display(moved);
      }

      // Fallback: links antigos/truncados — resolve por prefixo do slug
      if (productIdOrSlug.length >= 8) {
        const { data: matches, error: fbError } = await lookup()
          .like("store_slug", `${productIdOrSlug}%`)
          .limit(2);
        if (fbError) throw fbError;
        if (matches && matches.length === 1) return display(matches[0]);
      }

      return null;
    },

    enabled: !!productIdOrSlug && !!workspaceId,
  });
}

/**
 * IDs das categorias visíveis na loja (a própria e todas as de cima com «Mostrar na loja online»).
 * Partilha a leitura da árvore com useStoreCategories. `undefined` enquanto carrega.
 */
export function usePublicCategoryVisibility(
  workspaceId: string | null | undefined,
): Set<string> | undefined {
  const treeQ = useQuery({
    queryKey: ["store-category-tree-rpc", workspaceId],
    queryFn: () => fetchPublicCategoryTree(workspaceId!),
    enabled: !!workspaceId,
    staleTime: 5 * 60 * 1000,
  });
  return useMemo(
    () =>
      treeQ.data && workspaceId
        ? visibleCategoryIds(treeQ.data, workspaceId)
        : undefined,
    [treeQ.data, workspaceId],
  );
}

/** Categorias da loja tal como a RPC pública as devolve; `undefined` enquanto carrega. */
export function useStoreCategoryTree(workspaceId: string | null | undefined) {
  return useQuery({
    queryKey: ["store-category-tree-rpc", workspaceId],
    queryFn: () => fetchPublicCategoryTree(workspaceId!),
    enabled: !!workspaceId,
    staleTime: 5 * 60 * 1000,
  }).data;
}

/** Texto do endereço de cada categoria visível (id → slug); `undefined` enquanto carrega. */
export function useStoreCategorySlugs(
  workspaceId: string | null | undefined,
): Map<string, string> | undefined {
  const treeQ = useQuery({
    queryKey: ["store-category-tree-rpc", workspaceId],
    queryFn: () => fetchPublicCategoryTree(workspaceId!),
    enabled: !!workspaceId,
    staleTime: 5 * 60 * 1000,
  });
  return useMemo(
    () =>
      workspaceId && (treeQ.data || treeQ.isError)
        ? storeCategorySlugs(treeQ.data ?? [], workspaceId)
        : undefined,
    [treeQ.data, treeQ.isError, workspaceId],
  );
}

/**
 * Árvore pública completa (todas as categorias devolvidas pela RPC, incluindo as
 * ocultas que a RPC mostra a membros) + produtos publicados por categoria.
 * A visibilidade é decidida depois por `visibleCategoryIds` (templates da loja).
 */
export function useStoreCategoryTreeWithCounts(
  workspaceId: string | undefined,
) {
  const treeQ = useQuery({
    queryKey: ["store-category-tree-rpc", workspaceId],
    queryFn: () => fetchPublicCategoryTree(workspaceId!),
    enabled: !!workspaceId,
    staleTime: 5 * 60 * 1000,
  });
  const rowsQ = useStoreFacetRows(workspaceId, (rows) =>
    rows.filter((r) => r.store_category_id),
  );
  return {
    tree: treeQ.data as PublicCategoryRow[] | undefined,
    productRows: rowsQ.data as
      | Array<{
          store_category_id: string | null;
          workspace_id?: string | null | undefined;
        }>
      | undefined,
    isLoading: treeQ.isLoading || rowsQ.isLoading,
    isError: treeQ.isError || rowsQ.isError,
  };
}

export function useStoreCategories(workspaceId: string) {
  const treeQ = useQuery({
    queryKey: ["store-category-tree-rpc", workspaceId],
    queryFn: () => fetchPublicCategoryTree(workspaceId),
    enabled: !!workspaceId,
    staleTime: 5 * 60 * 1000,
  });
  const rowsQ = useStoreFacetRows(workspaceId, (rows) =>
    rows.filter((r) => r.store_category_id),
  );
  const data = useMemo(() => {
    if (!treeQ.data || !rowsQ.data) return undefined;
    const tree = treeQ.data;
    const counts = countByVisibleRoot(tree, rowsQ.data as any[], workspaceId);
    const deep = countByCategoryWithAncestors(
      tree,
      rowsQ.data as any[],
      workspaceId,
    );
    const visible = visibleCategoryIds(tree, workspaceId);
    const toStore = (
      c: PublicCategoryRow & { product_count?: number; children?: unknown[] },
    ): StoreCategory => ({
      ...c,
      slug: c.slug,
      description: c.description,
      position: c.position ?? 0,
      is_active: true,
      product_count: c.product_count ?? 0,
      children: (
        (c.children || []) as Array<
          PublicCategoryRow & { product_count: number; children: unknown[] }
        >
      ).map(toStore),
    });
    // Menu: raízes visíveis com pelo menos 1 produto público (incluindo descendentes),
    // cada uma com as subcategorias visíveis que têm produtos.
    return visibleRoots(tree, workspaceId)
      .map((c) =>
        toStore({
          ...c,
          product_count: counts[c.id] || 0,
          children: visibleChildren(tree, c.id, deep, visible),
        }),
      )
      .filter((c) => (c.product_count || 0) > 0);
  }, [treeQ.data, rowsQ.data, workspaceId]);
  return {
    data,
    isLoading: treeQ.isLoading || rowsQ.isLoading,
    isError: treeQ.isError || rowsQ.isError,
    error: treeQ.error || rowsQ.error,
  };
}

export type StoreHomeListKind = "best_sellers" | "on_sale" | "new_arrivals";

/**
 * Faixas da página inicial dos templates (Mais vendidos, Promoções, Novidades).
 * Leituras curtas (com limite) pela vista pública; as regras de escolha vêm de
 * `homeProductLists.ts`. Sem dados reais a lista fica vazia e a secção não aparece.
 */
export function useStoreHomeProducts(
  workspaceId: string | undefined,
  kind: StoreHomeListKind,
  salesCounts?: Map<string, number> | null,
) {
  // Mais vendidos: totais públicos (get_public_store_best_sellers), porque os visitantes não leem store_orders;
  // as contagens da página (salesCounts, só para membros) servem de recurso.
  const publicCounts = useStorePublicBestSellers(
    kind === "best_sellers" ? workspaceId : undefined,
  );
  const ids =
    kind === "best_sellers"
      ? bestSellerIds(publicCounts.data?.size ? publicCounts.data : salesCounts)
      : [];
  return useQuery({
    queryKey: ["store-home-products", workspaceId, kind, ids.join(",")],
    enabled: !!workspaceId && (kind !== "best_sellers" || ids.length > 0),
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<StoreProduct[]> => {
      const base = () =>
        publicStoreProducts()
          .select(STORE_LIST_SELECT)
          .eq("workspace_id", workspaceId!)
          .eq("store_published", true)
          .eq("ai_commerce_gate_blocked", false)
          .eq("status", "active");
      // Esgotados saem no cliente (isListable): um filtro neq no servidor também tiraria os sem estado (NULL).
      let rows: StoreProduct[];
      if (kind === "best_sellers") {
        const { data, error } = await base().in("id", ids);
        if (error) throw error;
        rows = orderByIds((data ?? []) as unknown as StoreProduct[], ids);
      } else if (kind === "on_sale") {
        // Datas da promoção filtradas no servidor antes do limite: promoções passadas ou futuras
        // não podem ocupar os candidatos e esconder as ativas.
        const nowIso = new Date().toISOString();
        const { data, error } = await base()
          .not("compare_at_price", "is", null)
          .or(`promo_start_at.is.null,promo_start_at.lte.${nowIso}`)
          .or(`promo_end_at.is.null,promo_end_at.gte.${nowIso}`)
          .order("compare_at_price", { ascending: false })
          .limit(HOME_LIST_CANDIDATES * 4);
        if (error) throw error;
        rows = activePromotions((data ?? []) as unknown as StoreProduct[]);
      } else {
        const { data, error } = await base()
          .order("created_at", { ascending: false })
          .order("id", { ascending: true })
          .limit(HOME_LIST_CANDIDATES);
        if (error) throw error;
        rows = ((data ?? []) as unknown as StoreProduct[])
          .filter(isListable)
          .slice(0, HOME_LIST_SIZE);
      }
      return withDisplayTitles(rows);
    },
  });
}

/** Unidades vendidas por produto publicado (encomendas pagas), lidas pela função pública da loja. */
export function useStorePublicBestSellers(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["store-public-best-sellers", workspaceId],
    enabled: !!workspaceId,
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: async (): Promise<Map<string, number>> => {
      const { data, error } = await (supabase as any).rpc(
        "get_public_store_best_sellers",
        {
          p_workspace_id: workspaceId,
          p_limit: HOME_LIST_CANDIDATES,
        },
      );
      // Sem a função (migração por aplicar) ou com erro: sem totais públicos; a secção usa o recurso ou esconde-se.
      if (error) return new Map();
      return new Map(
        ((data ?? []) as { product_id: string; units: number }[]).map((r) => [
          r.product_id,
          Number(r.units) || 0,
        ]),
      );
    },
  });
}
