// /llms.txt, /robots.txt e /sitemap.xml da loja que tem o domínio pedido.
// Uso: GET /functions/v1/store-public-files?host=<domínio>&file=llms.txt|robots.txt|sitemap.xml
// Público e só de leitura: devolve apenas o que a loja já mostra a qualquer visitante.
// 404 quando o domínio não é de nenhuma loja (ou é da plataforma): quem chama serve o ficheiro fixo.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { customDomainCandidates, isPlatformHost } from "../_shared/storeHost.ts";
import {
  buildStorePublicFile,
  STORE_PUBLIC_FILES,
  type PublicFilesCategory,
  type PublicFilesProduct,
  type PublicFilesStore,
} from "../_shared/storePublicFiles.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const QuerySchema = z.object({
  host: z.string().trim().min(3).max(253).regex(/^[a-z0-9.-]+$/i),
  file: z.enum(STORE_PUBLIC_FILES),
});

const text = (body: string, status: number, type = "text/plain; charset=utf-8", cache = "no-store") =>
  new Response(body, { status, headers: { ...corsHeaders, "Content-Type": type, "Cache-Control": cache } });

const PAGE = 1000;
const MAX_PRODUCTS = 50000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "HEAD") return text("method not allowed", 405);

  const params = new URL(req.url).searchParams;
  const parsed = QuerySchema.safeParse({ host: params.get("host") ?? "", file: params.get("file") ?? "" });
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: parsed.error.flatten().fieldErrors }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const { host, file } = parsed.data;
  if (isPlatformHost(host)) return text("not a store domain", 404);

  try {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
    const { data: stores, error: storeError } = await admin
      .from("store_settings")
      .select(
        "workspace_id, store_name, store_description, store_slug, custom_domain, prices_include_vat, vat_rate, seller_legal_name, seller_tax_id, seller_address, delivery_business_days, store_policies, business_page, product_page_config",
      )
      .in("custom_domain", customDomainCandidates(host))
      .order("created_at", { ascending: false })
      .limit(1);
    if (storeError) throw storeError;
    const store = (stores?.[0] ?? null) as PublicFilesStore | null;
    if (!store) return text("store not found", 404);

    let categories: PublicFilesCategory[] = [];
    const products: PublicFilesProduct[] = [];
    if (file !== "robots.txt") {
      const { data: cats, error: catError } = await admin
        .from("product_categories")
        .select("id, workspace_id, parent_id, name, position, store_visible, is_active")
        .eq("workspace_id", store.workspace_id)
        .order("id", { ascending: true })
        .limit(5000);
      if (catError) throw catError;
      categories = (cats ?? []) as PublicFilesCategory[];

      // Lidos como visitante anónimo: só entra o que a loja mostra (mesmas regras de acesso da loja).
      const pub = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
      for (let from = 0; from < MAX_PRODUCTS; from += PAGE) {
        const { data, error } = await pub
          .from("public_store_products")
          .select(
            "id, workspace_id, name, store_slug, short_description, images, updated_at, stock_status, track_stock, stock_quantity, stock_reserved, store_category_id, store_availability:metadata->store_availability",
          )
          .eq("workspace_id", store.workspace_id)
          .eq("store_published", true)
          .eq("status", "active")
          .eq("ai_commerce_gate_blocked", false)
          .order("id", { ascending: true })
          .range(from, from + PAGE - 1);
        if (error) throw error;
        products.push(...((data ?? []) as PublicFilesProduct[]));
        if (!data || data.length < PAGE) break;
      }
    }

    const body = buildStorePublicFile(file, store, categories, products);
    if (body === null) return text("store not found", 404);
    return text(
      req.method === "HEAD" ? "" : body,
      200,
      file === "sitemap.xml" ? "application/xml; charset=utf-8" : "text/plain; charset=utf-8",
      "public, max-age=3600, s-maxage=3600",
    );
  } catch (err) {
    console.error("[store-public-files]", host, file, (err as Error)?.message ?? err);
    // Falha = 503 sem cache: quem chama volta ao ficheiro fixo em vez de guardar um erro.
    return text("temporarily unavailable", 503);
  }
});
