// Metadados (<head>) de uma página da loja que tem o domínio pedido, para o HTML antes do JavaScript.
// Uso: GET /functions/v1/store-page-meta?host=<domínio>&path=<caminho>[&category=<id>][&page=<n>]
// «page» = página da lista de uma categoria (?page=2 no endereço da loja).
// Com &short=1 os endereços saem curtos (/categoria/x), para domínios em que o Worker os serve assim; «path» é sempre o caminho interno.
// Devolve JSON { siteName, head, body }: etiquetas prontas a pôr no <head> e texto para quem não corre JavaScript.
// Público e só de leitura: devolve apenas o que a loja já mostra a qualquer visitante.
// «status»: 404 = a página não existe. «redirect»: endereço certo da página (nome antigo, id, maiúsculas, barra no fim).
// 404 quando o domínio não é de nenhuma loja, é da plataforma, ou o caminho não é dessa loja:
// quem chama serve a página do alojamento sem alterações.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { parseCategoryContent } from "../_shared/storeCategoryContent.ts";
import { descendantCategoryIds, storeCategoryPath, storeCategorySlugs } from "../_shared/storeCategoryPath.ts";
import { customDomainCandidates, isPlatformHost } from "../_shared/storeHost.ts";
import { listedStoreProducts, storePublicBase, type PublicFilesProduct } from "../_shared/storePublicFiles.ts";
import { sortRecommended, type RankableProduct } from "../_shared/recommendedRank.ts";
import { parseStoreListPage, STORE_LIST_PAGE_SIZE, storeListPageCount } from "../_shared/storeListPage.ts";
import { shortenStoreUrls } from "../_shared/storeShortPath.ts";
import {
  firstSlideImage,
  productMainImage,
  renderStoreBoot,
  STORE_PRODUCT_COLUMNS,
  type StoreBoot,
} from "../_shared/storeBoot.ts";
import {
  buildCategoryPageMeta,
  buildMissingCategoryMeta,
  buildMissingProductMeta,
  buildProductPageMeta,
  buildStorePageMeta,
  findCategoryIdBySlug,
  parseStorePagePath,
  renderStorePageBody,
  renderStorePageHead,
  storePageRedirect,
  type PageMetaCategory,
  type PageMetaProduct,
  type PageMetaStore,
  type StorePageMeta,
} from "../_shared/storePageMeta.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const QuerySchema = z.object({
  host: z.string().trim().min(3).max(253).regex(/^[a-z0-9.-]+$/i),
  path: z.string().min(1).max(500).regex(/^\/[^\s]*$/),
  category: z.string().regex(UUID_RE).optional(),
  short: z.literal("1").optional(),
  page: z.string().max(10).optional(),
});

const json = (body: unknown, status: number, cache = "no-store") =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache },
  });

const PRODUCT_COLUMNS =
  "id, name, store_slug, store_category_id, short_description, seo_title, seo_description, base_price, currency, price_on_request, images, primary_image_index, sku, mpn, brand, gtin, barcode, schema_type, canonical_url, metadata, stock_status, track_stock, stock_quantity, stock_reserved";

/** Categorias por workspace (e fichas por categoria), guardadas 5 minutos: mudam pouco e são pedidas em todas as páginas. */
const CATEGORY_TTL_MS = 5 * 60 * 1000;
const categoryCache = new Map<string, { at: number; rows: PageMetaCategory[] }>();

// deno-lint-ignore no-explicit-any
async function loadCategories(admin: any, workspaceId: string): Promise<PageMetaCategory[]> {
  const hit = categoryCache.get(workspaceId);
  if (hit && Date.now() - hit.at < CATEGORY_TTL_MS) return hit.rows;
  const rows: PageMetaCategory[] = [];
  for (let from = 0; from < 5000; from += 1000) {
    const { data, error } = await admin
      .from("product_categories")
      .select("id, workspace_id, parent_id, name, slug, description, position, store_visible, is_active")
      .eq("workspace_id", workspaceId)
      .order("id", { ascending: true })
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...((data ?? []) as PageMetaCategory[]));
    if (!data || data.length < 1000) break;
  }
  categoryCache.set(workspaceId, { at: Date.now(), rows });
  return rows;
}

/** Texto e perguntas da categoria. São um extra: se a leitura falhar, a página sai sem eles. */
// deno-lint-ignore no-explicit-any
async function loadCategoryContent(admin: any, workspaceId: string, categoryId: string) {
  const { data, error } = await admin
    .from("product_categories")
    .select("page_content, page_faq")
    .eq("workspace_id", workspaceId)
    .eq("id", categoryId)
    .maybeSingle();
  if (error) console.error("[store-page-meta] texto da categoria", categoryId, error.message);
  return data ? parseCategoryContent(data.page_content, data.page_faq) : null;
}

/** Uma página da categoria com as fichas e o texto próprios; null quando a página não existe. */
// deno-lint-ignore no-explicit-any
async function categoryMeta(admin: any, store: PageMetaStore, categories: PageMetaCategory[], id: string, page: number) {
  const [products, content] = await Promise.all([
    loadCategoryProducts(store, categories, id),
    page === 1 ? loadCategoryContent(admin, store.workspace_id, id) : null,
  ]);
  if (page > storeListPageCount(products.length)) return null;
  const from = (page - 1) * STORE_LIST_PAGE_SIZE;
  return buildCategoryPageMeta(store, categories, id, products.slice(from, from + STORE_LIST_PAGE_SIZE), content, {
    page,
    total: products.length,
  });
}

type CategoryProduct = { id: string; name: string | null; store_slug: string | null };
const productsCache = new Map<string, { at: number; rows: CategoryProduct[] }>();

/** Todas as fichas à venda da categoria e das de baixo, com as regras do sitemap e a ordem da loja. */
async function loadCategoryProducts(
  store: PageMetaStore,
  categories: PageMetaCategory[],
  categoryId: string,
): Promise<CategoryProduct[]> {
  const hit = productsCache.get(categoryId);
  if (hit && Date.now() - hit.at < CATEGORY_TTL_MS) return hit.rows;
  const pub = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const ids = descendantCategoryIds(categories, categoryId);
  const read = (from: number, withCount = false) =>
    pub
      .from("public_store_products")
      .select(
        "id, workspace_id, name, store_slug, short_description, images, stock_status, track_stock, stock_quantity, stock_reserved, store_sort_order, store_featured, store_availability:metadata->store_availability",
        withCount ? { count: "exact" } : undefined,
      )
      .eq("workspace_id", store.workspace_id)
      .eq("store_published", true)
      .eq("status", "active")
      .eq("ai_commerce_gate_blocked", false)
      .in("store_category_id", ids)
      .order("id", { ascending: true })
      .range(from, from + 999);
  const first = await read(0, true);
  if (first.error) throw first.error;
  const starts: number[] = [];
  for (let from = 1000; from < (first.count ?? 0); from += 1000) starts.push(from);
  const rest = await Promise.all(starts.map((from) => read(from)));
  const all = [first, ...rest].flatMap((res) => {
    if (res.error) throw res.error;
    return (res.data ?? []) as unknown as (PublicFilesProduct & RankableProduct)[];
  });
  const listed = listedStoreProducts(store, all) as (PublicFilesProduct & RankableProduct)[];
  const rows = sortRecommended(listed).map((p) => ({
    id: p.id,
    name: p.name ?? null,
    store_slug: p.store_slug ?? null,
  }));
  productsCache.set(categoryId, { at: Date.now(), rows });
  return rows;
}

/**
 * Definições e template da loja, lidos como visitante, para seguirem no HTML. São um extra: null = a página pede-os.
 */
async function loadBoot(store: PageMetaStore): Promise<StoreBoot | null> {
  if (!store.store_slug) return null;
  const pub = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const [settings, template] = await Promise.all([
    pub.from("public_store_settings").select("*").eq("workspace_id", store.workspace_id).maybeSingle(),
    pub.rpc("get_public_store_template", { p_workspace_id: store.workspace_id }),
  ]);
  if (settings.error || template.error || !settings.data) {
    console.error("[store-page-meta] dados iniciais", (settings.error ?? template.error)?.message ?? "sem definições");
    return null;
  }
  return {
    at: Date.now(),
    workspaceId: store.workspace_id,
    slug: store.store_slug,
    settings: settings.data as Record<string, unknown>,
    template: template.data ?? null,
  };
}

/** Ficha completa, com as colunas que a página de produto pede. */
async function loadBootProduct(id: string): Promise<Record<string, unknown> | undefined> {
  const pub = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await pub.from("public_store_products").select(STORE_PRODUCT_COLUMNS).eq("id", id).maybeSingle();
  if (error) console.error("[store-page-meta] ficha inicial", id, error.message);
  return (data ?? undefined) as Record<string, unknown> | undefined;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return json({ error: "method not allowed" }, 405);

  const params = new URL(req.url).searchParams;
  const parsed = QuerySchema.safeParse({
    host: params.get("host") ?? "",
    path: params.get("path") ?? "",
    category: params.get("category") || undefined,
    short: params.get("short") || undefined,
    page: params.get("page") || undefined,
  });
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { host, path, category, short } = parsed.data;
  if (isPlatformHost(host)) return json({ error: "not a store domain" }, 404);

  try {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
    const { data: stores, error: storeError } = await admin
      .from("store_settings")
      .select(
        "workspace_id, store_name, store_description, store_slug, custom_domain, logo_url, banner_url, delivery_business_days, product_page_config",
      )
      .in("custom_domain", customDomainCandidates(host))
      .order("created_at", { ascending: false })
      .limit(1);
    if (storeError) throw storeError;
    const store = (stores?.[0] ?? null) as PageMetaStore | null;
    if (!store) return json({ error: "store not found" }, 404);

    const route = parseStorePagePath(path, store);
    if (!route) return json({ error: "not a store page" }, 404, "public, max-age=600, s-maxage=600");

    // Corre ao mesmo tempo que as leituras da página e nunca a faz falhar.
    const bootLoading = loadBoot(store).catch(() => null);
    let bootCategory: StoreBoot["category"];
    let bootProduct: Promise<Record<string, unknown> | undefined> | undefined;
    let meta: StorePageMeta | null = null;
    let redirect: string | null = null;
    if (route.kind === "product") {
      // Lida como visitante anónimo, com os mesmos filtros da ficha na loja.
      const pub = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
      const lookup = () =>
        pub
          .from("public_store_products")
          .select(PRODUCT_COLUMNS)
          .eq("workspace_id", store.workspace_id)
          .eq("store_published", true)
          .eq("ai_commerce_gate_blocked", false)
          .eq("status", "active");
      const isId = UUID_RE.test(route.ref);
      const ref = route.ref.toLowerCase();
      const find = async (column: string, value: string) => {
        const { data, error } = await lookup().eq(column, value).limit(1);
        if (error) throw error;
        return (data?.[0] ?? null) as PageMetaProduct | null;
      };
      let product = await find(isId ? "id" : "store_slug", ref);
      // Endereço anterior da ficha (product_store_slug_history).
      if (!product && !isId) {
        const { data: current, error: historyError } = await pub.rpc("resolve_product_store_slug", {
          p_workspace_id: store.workspace_id,
          p_slug: ref,
        });
        if (historyError) console.error("[store-page-meta] endereço antigo", ref, historyError.message);
        if (typeof current === "string" && current) product = await find("store_slug", current);
      }
      // Links antigos/truncados: como na loja, só vale se o prefixo der exatamente uma ficha.
      if (!product && !isId && ref.length >= 8) {
        const prefix = ref.replace(/[\\%_]/g, (c) => `\\${c}`);
        const { data: matches, error: prefixError } = await lookup().like("store_slug", `${prefix}%`).limit(2);
        if (prefixError) throw prefixError;
        if (matches?.length === 1) product = matches[0] as PageMetaProduct;
      }
      if (product) bootProduct = loadBootProduct(product.id).catch(() => undefined);
      if (product && !product.short_description?.trim() && !product.seo_description?.trim()) {
        // Sem descrição própria, a ficha usa a descrição curta do AI Commerce (se estiver ativo).
        const { data: ai } = await pub
          .from("product_ai_commerce")
          .select("ai_short_description")
          .eq("product_id", product.id)
          .eq("ai_commerce_enabled", true)
          .limit(1);
        product = { ...product, ai_short_description: ai?.[0]?.ai_short_description ?? null };
      }
      const categories = product?.store_category_id ? await loadCategories(admin, store.workspace_id) : [];
      meta = product ? buildProductPageMeta(store, product, categories) : buildMissingProductMeta(store, route.ref);
      redirect = storePageRedirect(store, path, route, product?.store_slug);
    } else if (route.kind === "category") {
      const categories = await loadCategories(admin, store.workspace_id);
      const slug = route.slug.toLowerCase();
      const id = findCategoryIdBySlug(store, categories, slug);
      meta = id
        ? await categoryMeta(admin, store, categories, id, parseStoreListPage(parsed.data.page))
        : null;
      meta ??= buildMissingCategoryMeta(store, route.slug);
      if (id) {
        redirect = storePageRedirect(store, path, route, slug);
        bootCategory = { id, slug };
      }
    } else {
      const categories = route.kind === "store" ? await loadCategories(admin, store.workspace_id) : [];
      // Endereço antigo (?category=<id>): a página é a da categoria, no endereço novo.
      const slug = category ? storeCategorySlugs(categories, store.workspace_id).get(category) : undefined;
      if (category && slug) {
        meta = await categoryMeta(admin, store, categories, category, 1);
        redirect = storeCategoryPath(store.store_slug ?? "", slug);
      } else {
        meta = buildStorePageMeta(store, route, categories);
      }
    }
    if (!meta) return json({ error: "store not found" }, 404);
    const origin = storePublicBase(store)?.origin;
    const visible = (text: string) =>
      short && origin && store.store_slug ? shortenStoreUrls(text, origin, store.store_slug) : text;

    // Os dados iniciais só vão nas páginas que existem; um redirecionamento não os usa.
    const boot = meta.status || redirect ? null : await bootLoading;
    let bootHead = "";
    if (boot) {
      const product = await bootProduct;
      if (bootCategory) boot.category = bootCategory;
      if (product) boot.product = product;
      const image =
        route.kind === "store" ? firstSlideImage(boot.template) : route.kind === "product" ? productMainImage(product) : null;
      bootHead = "\n" + renderStoreBoot(boot, image);
    }

    return json(
      {
        siteName: meta.siteName,
        head: visible(renderStorePageHead(meta)) + bootHead,
        body: visible(renderStorePageBody(meta)),
        ...(meta.status ? { status: meta.status } : {}),
        ...(redirect ? { redirect } : {}),
      },
      200,
      "public, max-age=600, s-maxage=600",
    );
  } catch (err) {
    console.error("[store-page-meta]", host, path, (err as Error)?.message ?? err);
    // Falha = 503 sem cache: quem chama serve a página do alojamento em vez de guardar um erro.
    return json({ error: "temporarily unavailable" }, 503);
  }
});
