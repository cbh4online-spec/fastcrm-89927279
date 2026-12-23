// FastCRM — Sitemap dinâmico
// Gera XML com todas as entidades SEO publicadas (blog, glossary, keywords, etc.)
// e as páginas públicas das lojas (loja + fichas de produto indexáveis).
// Acessível em: https://<project>.supabase.co/functions/v1/sitemap-dynamic
// Mapear para /sitemap-dynamic.xml via Cloudflare Worker ou redirect.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildStoreSitemapEntries, type SitemapProduct, type SitemapStore } from "../_shared/storeSitemap.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BASE_URL = Deno.env.get("PUBLIC_BASE_URL") ?? "https://fastcrm.metodopare.ai";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Mapeamento entity_type → prefixo de URL público
const TYPE_PREFIX: Record<string, string> = {
  blog_post: "/blog",
  guide: "/guides",
  glossary_term: "/glossary",
  keyword: "/keywords",
  template: "/templates",
  tool: "/tools",
  comparison: "/compare",
  category: "/categories",
};

function escapeXml(str: string): string {
  return str.replace(/[<>&'"]/g, (c) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;",
  }[c]!));
}

// Limite do protocolo sitemap: 50 000 URLs por ficheiro.
const MAX_URLS = 50000;
const PAGE_SIZE = 1000; // a API devolve no máximo 1000 linhas por pedido

// deno-lint-ignore no-explicit-any
async function loadStoreEntries(supabase: any) {
  const { data: stores, error: storesError } = await supabase
    .from("store_settings")
    .select("workspace_id, store_slug, custom_domain, updated_at")
    .not("store_slug", "is", null);
  if (storesError || !stores?.length) {
    if (storesError) console.error("[sitemap-dynamic] stores error", storesError);
    return [];
  }

  // Uma loja de cada vez, em páginas de 1000, até ao limite do sitemap.
  const products: SitemapProduct[] = [];
  for (const store of stores as SitemapStore[]) {
    for (let from = 0; products.length < MAX_URLS; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from("products")
        .select("id, workspace_id, name, store_slug, short_description, images, updated_at")
        .eq("workspace_id", store.workspace_id)
        .eq("store_published", true)
        .eq("status", "active")
        .eq("ai_commerce_gate_blocked", false)
        .order("id", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (error) {
        console.error("[sitemap-dynamic] products error", store.workspace_id, error);
        break;
      }
      products.push(...((data ?? []) as SitemapProduct[]));
      if (!data || data.length < PAGE_SIZE) break;
    }
    if (products.length >= MAX_URLS) break;
  }

  return buildStoreSitemapEntries(stores as SitemapStore[], products, BASE_URL);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    const { data, error } = await supabase
      .from("seo_entities")
      .select("entity_type, slug, priority, change_frequency, published_at, canonical_url")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(5000);

    if (error) {
      console.error("[sitemap-dynamic] db error", error);
      return new Response(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`,
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/xml; charset=utf-8" } },
      );
    }

    const urls = (data ?? [])
      .map((row) => {
        const prefix = TYPE_PREFIX[row.entity_type as string];
        if (!prefix || !row.slug) return null;
        const loc = row.canonical_url || `${BASE_URL}${prefix}/${row.slug}`;
        // Só a data real de publicação; sem ela, o <lastmod> é omitido.
        const lastmod = row.published_at
          ? new Date(row.published_at as string).toISOString().slice(0, 10)
          : null;
        const priority = (row.priority ?? 0.6).toString();
        const changefreq = row.change_frequency ?? "monthly";
        return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ""}    <changefreq>${escapeXml(changefreq)}</changefreq>\n    <priority>${escapeXml(priority)}</priority>\n  </url>`;
      })
      .filter(Boolean) as string[];

    // Lojas públicas: página da loja + fichas indexáveis. Uma falha aqui nunca
    // apaga as restantes entradas do sitemap.
    let storeUrls: string[] = [];
    try {
      const entries = await loadStoreEntries(supabase);
      storeUrls = entries
        .slice(0, Math.max(0, MAX_URLS - urls.length))
        .map((e) => `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n${e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>\n` : ""}    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`);
    } catch (storeErr) {
      console.error("[sitemap-dynamic] store entries failed", storeErr);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls, ...storeUrls].join("\n")}\n</urlset>`;

    return new Response(xml, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (err) {
    console.error("[sitemap-dynamic] fatal", err);
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`,
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/xml; charset=utf-8" } },
    );
  }
});
