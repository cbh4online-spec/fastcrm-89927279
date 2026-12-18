import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { storeBaseUrl } from "../_shared/storeSitemap.ts";
import { isOutOfStock } from "../_shared/storeProductFeed.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const workspaceSlug = url.searchParams.get("slug");

    if (!workspaceSlug) {
      return new Response("Missing slug parameter", { status: 400, headers: corsHeaders });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // A loja é identificada pelo slug da loja (store_settings), não pelo slug do workspace.
    const { data: store } = await supabase
      .from("store_settings")
      .select("workspace_id, store_slug, custom_domain, hide_out_of_stock")
      .eq("store_slug", workspaceSlug)
      .maybeSingle();

    if (!store) {
      return new Response("Store not found", { status: 404, headers: corsHeaders });
    }

    // Produtos publicados; sem stock ficam fora quando a loja os esconde.
    // A API devolve no máximo 1000 linhas por pedido: ler por páginas.
    const rows: any[] = [];
    for (let from = 0; from < 50000; from += 1000) {
      const { data, error } = await supabase
        .from("products")
        .select("id, store_slug, updated_at, stock_status, stock_quantity, track_stock")
        .eq("workspace_id", store.workspace_id)
        .eq("store_published", true)
        .eq("status", "active")
        .order("updated_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + 999);
      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    const products = store.hide_out_of_stock ? rows.filter((p: any) => !isOutOfStock(p)) : rows;

    const baseUrl = storeBaseUrl(store, url.searchParams.get("base_url") || "https://fastcrm.metodopare.ai");
    const storeBase = `${baseUrl}/store/${workspaceSlug}`;
    const now = new Date().toISOString().split("T")[0];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${storeBase}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${storeBase}/wishlist</loc>
    <changefreq>weekly</changefreq>
    <priority>0.3</priority>
  </url>`;

    if (products) {
      for (const p of products) {
        const lastmod = p.updated_at ? p.updated_at.split("T")[0] : now;
        xml += `
  <url>
    <loc>${storeBase}/product/${p.store_slug || p.id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
      }
    }

    xml += `\n</urlset>`;

    return new Response(xml, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    return new Response("Internal error", { status: 500, headers: corsHeaders });
  }
});
