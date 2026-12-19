// Metadados (<head>) de uma página da loja que tem o domínio pedido, para o HTML antes do JavaScript.
// Uso: GET /functions/v1/store-page-meta?host=<domínio>&path=<caminho>[&category=<id>]
// Devolve JSON { siteName, head, body }: etiquetas prontas a pôr no <head> e texto para quem não corre JavaScript.
// Público e só de leitura: devolve apenas o que a loja já mostra a qualquer visitante.
// 404 quando o domínio não é de nenhuma loja, é da plataforma, ou o caminho não é dessa loja:
// quem chama serve a página do alojamento sem alterações.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { visibleCategoryIds } from "../_shared/storeCategoryVisibility.ts";
import { customDomainCandidates, isPlatformHost } from "../_shared/storeHost.ts";
import {
  buildMissingProductMeta,
  buildProductPageMeta,
  buildStorePageMeta,
  parseStorePagePath,
  renderStorePageBody,
  renderStorePageHead,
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
});

const json = (body: unknown, status: number, cache = "no-store") =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache },
  });

const PRODUCT_COLUMNS =
  "id, name, store_slug, short_description, seo_title, seo_description, base_price, currency, price_on_request, images, primary_image_index, sku, mpn, brand, gtin, barcode, schema_type, canonical_url, metadata, stock_status, track_stock, stock_quantity, stock_reserved";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return json({ error: "method not allowed" }, 405);

  const params = new URL(req.url).searchParams;
  const parsed = QuerySchema.safeParse({
    host: params.get("host") ?? "",
    path: params.get("path") ?? "",
    category: params.get("category") || undefined,
  });
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { host, path, category } = parsed.data;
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
    if (!route) return json({ error: "not a store page" }, 404);

    let meta: StorePageMeta | null = null;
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
      const { data, error } = await lookup().eq(isId ? "id" : "store_slug", route.ref).limit(1);
      if (error) throw error;
      let product = (data?.[0] ?? null) as PageMetaProduct | null;
      // Links antigos/truncados: como na loja, só vale se o prefixo der exatamente uma ficha.
      if (!product && !isId && route.ref.length >= 8) {
        const prefix = route.ref.replace(/[\\%_]/g, (c) => `\\${c}`);
        const { data: matches, error: prefixError } = await lookup().like("store_slug", `${prefix}%`).limit(2);
        if (prefixError) throw prefixError;
        if (matches?.length === 1) product = matches[0] as PageMetaProduct;
      }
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
      meta = product ? buildProductPageMeta(store, product) : buildMissingProductMeta(store, route.ref);
    } else {
      let visibleCategory: { id: string; name: string } | null = null;
      if (route.kind === "store" && category) {
        const { data: cats, error: catError } = await admin
          .from("product_categories")
          .select("id, workspace_id, parent_id, name, store_visible, is_active")
          .eq("workspace_id", store.workspace_id)
          .order("id", { ascending: true })
          .limit(5000);
        if (catError) throw catError;
        const visible = visibleCategoryIds(cats ?? [], store.workspace_id);
        const found = (cats ?? []).find((c) => c.id === category);
        if (found?.name && visible.has(found.id)) visibleCategory = { id: found.id, name: found.name };
      }
      meta = buildStorePageMeta(store, route, visibleCategory);
    }
    if (!meta) return json({ error: "store not found" }, 404);

    return json(
      { siteName: meta.siteName, head: renderStorePageHead(meta), body: renderStorePageBody(meta) },
      200,
      "public, max-age=600, s-maxage=600",
    );
  } catch (err) {
    console.error("[store-page-meta]", host, path, (err as Error)?.message ?? err);
    // Falha = 503 sem cache: quem chama serve a página do alojamento em vez de guardar um erro.
    return json({ error: "temporarily unavailable" }, 503);
  }
});
