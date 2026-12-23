/**
 * ai-commerce-autofill
 *
 * Gera sugestões de conteúdo AI Commerce (título, descrições, público-alvo,
 * casos de uso, funcionalidades, FAQ, palavras-chave, SEO) a partir dos dados
 * REAIS do produto. Nunca inventa preços, stock, GTIN/MPN nem promessas legais.
 *
 * O conteúdo é gerado em _shared/ai-commerce/autofillCore.ts (o mesmo que o
 * processamento em massa no servidor usa).
 *
 * Segurança: usa o JWT do utilizador (RLS) para ler o produto — se o produto não
 * pertencer a um workspace do utilizador, a leitura falha e responde 404.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  AUTOFILL_PRODUCT_COLUMNS,
  generateAICommerceSuggestion,
  safeStoreBaseUrl,
} from "../_shared/ai-commerce/autofillCore.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const { productId, baseUrl, draft } = body ?? {};
    const hasProductId = productId && UUID.test(String(productId));
    const hasDraft = draft && typeof draft === "object" && typeof draft.name === "string" && draft.name.trim().length >= 3;
    if (!hasProductId && !hasDraft) return json({ error: "invalid_product" }, 400);

    const safeBaseUrl = safeStoreBaseUrl(baseUrl);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: user } = await supabase.auth.getUser();
    if (!user?.user) return json({ error: "unauthorized" }, 401);

    let product: Record<string, unknown> | null = null;

    if (hasProductId) {
      const { data, error: productError } = await supabase
        .from("products")
        .select(AUTOFILL_PRODUCT_COLUMNS)
        .eq("id", productId)
        .maybeSingle();
      if (productError || !data) return json({ error: "not_found" }, 404);
      product = data as Record<string, unknown>;
    } else {
      // Produto ainda não criado: usa apenas os dados do rascunho do formulário.
      const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : null);
      let workspaceId: string | null = null;
      if (draft.workspaceId && UUID.test(String(draft.workspaceId))) {
        // Confirma acesso ao workspace via RLS antes de usar para instrumentação.
        const { data: ws } = await supabase
          .from("workspaces")
          .select("id")
          .eq("id", draft.workspaceId)
          .maybeSingle();
        workspaceId = (ws?.id as string | null) ?? null;
      }
      product = {
        id: null,
        workspace_id: workspaceId,
        name: clean(draft.name, 250),
        sku: clean(draft.sku, 80),
        brand: clean(draft.brand, 120),
        category: clean(draft.category, 120),
        subcategory: null,
        product_type: clean(draft.productType, 40),
        short_description: clean(draft.shortDescription, 1000),
        commercial_description: clean(draft.commercialDescription, 5000),
        store_slug: null,
      };
    }

    const result = await generateAICommerceSuggestion(supabase, product, safeBaseUrl);
    return json(result.body, result.status);
  } catch (error) {
    console.error("ai-commerce-autofill error:", error instanceof Error ? error.message : error);
    return json({ error: "internal_error" }, 500);
  }
});
