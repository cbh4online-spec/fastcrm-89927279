// Feed público de produtos (RSS/XML Google Merchant) para o Meta Commerce Manager.
// Uso: GET /functions/v1/store-facebook-feed?slug=<store_slug>
// Só expõe produtos publicados na loja (dados já públicos na loja online).
// Os produtos são lidos com a chave pública (anon), por isso as mesmas regras RLS da loja
// aplicam-se ao feed: se a loja esconde os produtos sem stock, o feed também os omite.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { storeFeedPrice } from '../_shared/storeFeedPrice.ts';
import { visibleCategoryIds } from '../_shared/storeCategoryVisibility.ts';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const DEFAULT_DOMAIN = "fastcrm.metodopare.ai";

const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const slug = new URL(req.url).searchParams.get("slug")?.trim();
  if (!slug || !/^[a-z0-9-]{1,80}$/i.test(slug)) return json({ error: "slug required" }, 400);

  const sb = createClient(SUPABASE_URL, SERVICE_KEY);
  // Leitura dos produtos como visitante anónimo: o feed mostra exatamente o que a loja mostra.
  const pub = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { data: settings } = await sb
    .from("store_settings")
    .select("workspace_id, store_name, custom_domain, hide_out_of_stock")
    .eq("store_slug", slug)
    .maybeSingle();
  if (!settings) return json({ error: "store not found" }, 404);

  const domain = (settings.custom_domain || DEFAULT_DOMAIN).replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const storeUrl = `https://${domain}/store/${slug}`;

  const all: any[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await pub
      .from("products")
      .select("id, name, short_description, commercial_description, base_price, currency, sku, mpn, brand, gtin, barcode, category, images, primary_image_index, stock_status, stock_quantity, track_stock, product_condition, store_slug, tax_rate_estimate_pct, store_category_id")
      .eq("workspace_id", settings.workspace_id)
      .eq("store_published", true)
      .eq("status", "active")
      .gt("base_price", 0)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + 999);
    if (error) {
      console.error("[store-facebook-feed]", error.message);
      return json({ error: "feed_unavailable" }, 500);
    }
    all.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }

  // Categoria oculta da loja online (ou por baixo de uma oculta) não vai para o feed como product_type
  const { data: cats } = await sb
    .from("product_categories")
    .select("id, workspace_id, parent_id, store_visible, is_active")
    .eq("workspace_id", settings.workspace_id);
  const visibleCats = visibleCategoryIds(cats ?? [], settings.workspace_id);
  const categoryFor = (p: any): string | null =>
    !p.category ? null : !p.store_category_id || visibleCats.has(p.store_category_id) ? p.category : null;

  const isOut = (p: any) =>
    p.stock_status === "out_of_stock" || (p.track_stock && Number(p.stock_quantity ?? 0) <= 0 && p.stock_status !== "available");
  // Loja que esconde produtos sem stock: também ficam fora do feed (o RLS já os filtra; isto é só redundância).
  const listed = settings.hide_out_of_stock ? all.filter((p) => !isOut(p)) : all;

  // O Meta e o Google exigem ids únicos: um SKU repetido em vários produtos passa a usar o id interno.
  const skuCount = new Map<string, number>();
  for (const p of listed) if (p.sku) skuCount.set(p.sku, (skuCount.get(p.sku) ?? 0) + 1);
  const feedId = (p: any) => (p.sku && skuCount.get(p.sku) === 1 ? p.sku : p.id);

  const items = listed.map((p) => {
    const imgs: string[] = Array.isArray(p.images) ? p.images.filter((u: unknown) => typeof u === "string" && u) : [];
    const main = imgs[p.primary_image_index ?? 0] || imgs[0] || "";
    const extra = imgs.filter((u) => u !== main).slice(0, 10);
    // Match the public product page and B2C checkout; never add VAT twice.
    const price = storeFeedPrice(Number(p.base_price));
    const out = isOut(p);
    const condition = p.product_condition === "used" ? "used" : p.product_condition === "refurbished" ? "refurbished" : "new";
    const desc = String(p.short_description || p.commercial_description || p.name || "").replace(/<[^>]*>/g, "").slice(0, 5000);
    const gtin = p.gtin || p.barcode;
    return [
      "    <item>",
      `      <g:id>${esc(feedId(p))}</g:id>`,
      `      <g:title>${esc(String(p.name || "").slice(0, 150))}</g:title>`,
      `      <g:description>${esc(desc)}</g:description>`,
      `      <g:link>${esc(`${storeUrl}/product/${p.store_slug || p.id}`)}</g:link>`,
      `      <g:image_link>${esc(main)}</g:image_link>`,
      ...extra.map((u) => `      <g:additional_image_link>${esc(u)}</g:additional_image_link>`),
      `      <g:price>${price} ${esc(p.currency || "EUR")}</g:price>`,
      `      <g:availability>${out ? "out of stock" : "in stock"}</g:availability>`,
      `      <g:condition>${condition}</g:condition>`,
      `      <g:brand>${esc(p.brand || settings.store_name || "Loja")}</g:brand>`,
      p.mpn || p.sku ? `      <g:mpn>${esc(p.mpn || p.sku)}</g:mpn>` : "",
      gtin ? `      <g:gtin>${esc(gtin)}</g:gtin>` : "",
      categoryFor(p) ? `      <g:product_type>${esc(categoryFor(p)!)}</g:product_type>` : "",
      "    </item>",
    ].filter(Boolean).join("\n");
  });

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${esc(settings.store_name || "Loja")}</title>
    <link>${esc(storeUrl)}</link>
    <description>Catálogo de produtos</description>
${items.join("\n")}
  </channel>
</rss>`;

  return new Response(feed, {
    headers: { ...corsHeaders, "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
});
