// Feed público de produtos (RSS/XML Google Merchant) para o Meta Commerce Manager.
// Uso: GET /functions/v1/store-facebook-feed?slug=<store_slug>
// Só expõe produtos publicados na loja (dados já públicos na loja online).
// Os produtos são lidos com a chave pública (anon), por isso as mesmas regras RLS da loja
// aplicam-se ao feed: se a loja esconde os produtos sem stock, o feed também os omite.
// Leitura e formato partilhados com store-product-feed em _shared/storeProductFeed.ts.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { buildProductFeedXml, PRODUCT_FEED_FIELDS } from "../_shared/storeProductFeed.ts";
import { loadShippingMethods } from "../_shared/storeShippingData.ts";
import { loadStoreAvailabilityDefault } from "../_shared/store-pricing.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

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
    .select("workspace_id, store_name, store_description, custom_domain, hide_out_of_stock, product_page_config")
    .eq("store_slug", slug)
    .maybeSingle();
  if (!settings) return json({ error: "store not found" }, 404);

  const products: any[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await pub
      .from("public_store_products")
      .select(PRODUCT_FEED_FIELDS)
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
    products.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }

  const { data: cats } = await sb
    .from("product_categories")
    .select("id, workspace_id, parent_id, store_visible, is_active")
    .eq("workspace_id", settings.workspace_id);

  // Portes no feed: mesmas regras do checkout. Falha a ler = feed sem portes (o Merchant Center usa os da conta).
  let shippingMethods: any[] = [];
  try {
    shippingMethods = await loadShippingMethods(sb, settings.workspace_id);
  } catch (e) {
    console.error("[store-facebook-feed] shipping", (e as Error).message);
  }

  const storeAvailabilityDefault = await loadStoreAvailabilityDefault(sb, settings.workspace_id);

  const { xml } = buildProductFeedXml({
    slug,
    settings,
    products,
    categories: cats ?? [],
    shippingMethods,
    storeAvailabilityDefault,
    channelDescription: "Catálogo de produtos",
  });

  return new Response(xml, {
    headers: { ...corsHeaders, "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
});
