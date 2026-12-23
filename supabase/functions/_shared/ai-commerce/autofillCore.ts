/**
 * Núcleo do «Preencher com IA (AI Commerce)»: gera as sugestões a partir dos dados
 * REAIS de um produto já lido. Usado pela função ai-commerce-autofill (JWT do
 * utilizador, RLS) e pelo processamento em massa no servidor (ai-commerce-bulk-worker,
 * service role, limitado ao workspace da tarefa), para que os dois deem o mesmo resultado.
 *
 * Nunca inventa preços, stock, GTIN/MPN nem promessas legais.
 */
// deno-lint-ignore-file no-explicit-any
import { logAIUsage } from "../ai-instrumentation.ts";

const SCHEMA_TYPES = ["Product", "SoftwareApplication", "Service", "Course"];

export const AUTOFILL_PRODUCT_COLUMNS =
  "id, workspace_id, name, sku, brand, manufacturer, model, specifications, warranty_months, warranty_type, category, subcategory, product_type, short_description, commercial_description, base_price, currency, stock_status, main_benefits, benefits, features, target_audience, problem_solved, use_cases, seo_title, seo_description, store_slug, schema_type, canonical_url, checkout_url, languages, countries";

export interface AutofillResult {
  status: number;
  body: Record<string, unknown>;
}

/** Normaliza o URL público da loja (só https, sem barra final). */
export function safeStoreBaseUrl(baseUrl: unknown): string | null {
  return typeof baseUrl === "string" && /^https:\/\/[a-z0-9.-]+(\/)?$/i.test(baseUrl.trim())
    ? baseUrl.trim().replace(/\/+$/, "")
    : null;
}

export async function generateAICommerceSuggestion(
  supabase: any,
  product: Record<string, unknown>,
  safeBaseUrl: string | null,
): Promise<AutofillResult> {
  // Publicação externa: URLs derivadas da loja real (nunca inventadas).
  let workspaceSlug: string | null = null;
  if (product.workspace_id) {
    const { data: storeSettings } = await supabase
      .from("store_settings")
      .select("store_slug")
      .eq("workspace_id", product.workspace_id as string)
      .maybeSingle();
    workspaceSlug = (storeSettings?.store_slug as string | null) ?? null;

    if (!workspaceSlug) {
      const { data: ws } = await supabase
        .from("workspaces")
        .select("slug")
        .eq("id", product.workspace_id as string)
        .maybeSingle();
      workspaceSlug = (ws?.slug as string | null) ?? null;
    }
  }

  const storeSlug = (product.store_slug as string | null) ?? null;
  const canonicalUrl =
    safeBaseUrl && workspaceSlug && storeSlug
      ? `${safeBaseUrl}/store/${workspaceSlug}/product/${storeSlug}`
      : "";
  const checkoutUrl =
    safeBaseUrl && workspaceSlug ? `${safeBaseUrl}/store/${workspaceSlug}/checkout` : "";

  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) return { status: 500, body: { error: "ai_not_configured" } };

  const facts = {
    nome: product.name,
    sku: product.sku,
    marca: product.brand,
    fabricante: product.manufacturer,
    modelo: product.model,
    especificacoes: product.specifications ?? null,
    garantia_meses: product.warranty_months ?? null,
    categoria: product.category,
    subcategoria: product.subcategory,
    tipo: product.product_type,
    descricao_curta: product.short_description,
    descricao_comercial: product.commercial_description,
    beneficios: product.main_benefits ?? product.benefits ?? null,
    funcionalidades: product.features ?? null,
    publico_alvo: product.target_audience,
    problema: product.problem_solved,
    casos_uso: product.use_cases,
    seo_title: product.seo_title,
    seo_description: product.seo_description,
  };

  const systemPrompt = `És especialista em conteúdo de e-commerce para motores de IA e agentes de compra, em português de Portugal.
Regras rígidas:
- Usa APENAS os factos fornecidos e conhecimento genérico e seguro sobre a categoria do produto.
- NUNCA inventes preços, stock, prazos de entrega, certificações, GTIN nem MPN.
- Se não houver informação suficiente para um campo, devolve string vazia, lista vazia, objeto vazio ou null.
- Tom claro, factual, sem exageros de marketing.
Responde APENAS com JSON válido:
{"ai_title":"","ai_category":"","ai_short_description":"","ai_long_description":"","ai_target_audience":"","ai_problem_solved":"","ai_use_cases":[],"ai_key_features":[],"ai_keywords":[],"ai_recommendation_context":"","ai_exclusions":"","ai_faq":[{"question":"","answer":""}],"seo_title":"","seo_description":"","main_benefits":[],"schema_type":"","brand":"","manufacturer":"","model":"","warranty_months":null,"warranty_type":"","specifications":{}}
Limites: ai_title <=150 car., ai_short_description <=300 car., ai_long_description entre 250 e 1200 car., seo_title <=60 car., seo_description <=155 car., 3 a 6 casos de uso, 3 a 8 funcionalidades, 5 a 12 palavras-chave, 3 a 5 perguntas de FAQ, 3 a 6 benefícios (frases curtas, orientadas a resultado, sem números inventados).
schema_type: escolhe exatamente um de "Product", "SoftwareApplication", "Service", "Course" conforme a natureza do produto; se houver dúvida usa "Product".
Dados técnicos (sugestões para o utilizador revisar antes de gravar):
- brand / manufacturer / model: deduz apenas do nome, SKU ou marca já indicados. Se não for inequívoco, devolve string vazia.
- warranty_months: usa 36 e warranty_type "legal" quando o produto é bem de consumo vendido na UE; usa outro valor apenas se constar nos factos. Caso contrário null e "".
- specifications: objeto simples chave→valor (máx. 15 entradas) com características técnicas típicas e verificáveis da gama (ex.: "Resolução": "5 MP"). Nunca inclui preço, stock, prazos ou certificações.`;

  const start = Date.now();
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Dados reais do produto (JSON):\n${JSON.stringify(facts, null, 2)}` },
      ],
    }),
  });

  const workspaceId = product.workspace_id as string | null;

  if (!response.ok) {
    if (workspaceId) {
      logAIUsage({
        workspace_id: workspaceId,
        feature: "ai-commerce-autofill",
        model: "google/gemini-3-flash-preview",
        tokens_input: 0,
        tokens_output: 0,
        latency_ms: Date.now() - start,
        was_error: true,
        error_type: `http_${response.status}`,
      });
    }
    if (response.status === 429) return { status: 429, body: { error: "rate_limited" } };
    if (response.status === 402) return { status: 402, body: { error: "no_credits" } };
    return { status: 502, body: { error: "ai_error" } };
  }

  const aiData = await response.json();
  if (workspaceId) {
    logAIUsage({
      workspace_id: workspaceId,
      feature: "ai-commerce-autofill",
      model: "google/gemini-3-flash-preview",
      tokens_input: aiData?.usage?.prompt_tokens ?? 0,
      tokens_output: aiData?.usage?.completion_tokens ?? 0,
      latency_ms: Date.now() - start,
      was_error: false,
    });
  }

  const content: string = aiData?.choices?.[0]?.message?.content ?? "";
  const match = content.match(/\{[\s\S]*\}/);
  if (!match) return { status: 502, body: { error: "invalid_ai_response" } };

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    return { status: 502, body: { error: "invalid_ai_response" } };
  }

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const list = (v: unknown, max: number, maxLen = 200) =>
    Array.isArray(v)
      ? v.filter((i) => typeof i === "string" && i.trim()).slice(0, max).map((i) => (i as string).trim().slice(0, maxLen))
      : [];

  const faq = Array.isArray(parsed.ai_faq)
    ? (parsed.ai_faq as unknown[])
        .filter((e): e is Record<string, unknown> => !!e && typeof e === "object")
        .map((e) => ({ question: str(e.question, 250), answer: str(e.answer, 1500) }))
        .filter((e) => e.question && e.answer)
        .slice(0, 5)
    : [];

  // Especificações técnicas: objeto simples chave→valor, sem preços/stock.
  const FORBIDDEN_SPEC = /(pre[çc]o|price|stock|iva|vat|custo|prazo|entrega|garantia\s*$)/i;
  const specifications: Record<string, string> = {};
  if (parsed.specifications && typeof parsed.specifications === "object" && !Array.isArray(parsed.specifications)) {
    for (const [k, v] of Object.entries(parsed.specifications as Record<string, unknown>)) {
      const key = str(k, 60);
      const value = str(typeof v === "number" ? String(v) : v, 200);
      if (!key || !value || FORBIDDEN_SPEC.test(key)) continue;
      specifications[key] = value;
      if (Object.keys(specifications).length >= 15) break;
    }
  }

  const warrantyMonthsRaw = Number(parsed.warranty_months);
  const warrantyMonths =
    Number.isFinite(warrantyMonthsRaw) && warrantyMonthsRaw > 0 && warrantyMonthsRaw <= 240
      ? Math.round(warrantyMonthsRaw)
      : null;
  const warrantyType = ["manufacturer", "store", "legal"].includes(str(parsed.warranty_type, 20))
    ? str(parsed.warranty_type, 20)
    : "";

  return {
    status: 200,
    body: {
    suggestion: {
      brand: str(parsed.brand, 120),
      manufacturer: str(parsed.manufacturer, 120),
      model: str(parsed.model, 120),
      warranty_months: warrantyMonths,
      warranty_type: warrantyType,
      specifications,
      ai_title: str(parsed.ai_title, 150),
      ai_category: str(parsed.ai_category, 120),
      ai_short_description: str(parsed.ai_short_description, 400),
      ai_long_description: str(parsed.ai_long_description, 5000),
      ai_target_audience: str(parsed.ai_target_audience, 800),
      ai_problem_solved: str(parsed.ai_problem_solved, 800),
      ai_use_cases: list(parsed.ai_use_cases, 6),
      ai_key_features: list(parsed.ai_key_features, 8),
      ai_keywords: list(parsed.ai_keywords, 12, 60),
      ai_recommendation_context: str(parsed.ai_recommendation_context, 1500),
      ai_exclusions: str(parsed.ai_exclusions, 1000),
      ai_faq: faq,
      seo_title: str(parsed.seo_title, 60),
      seo_description: str(parsed.seo_description, 160),
      main_benefits: list(parsed.main_benefits, 6, 180),
      schema_type: SCHEMA_TYPES.includes(str(parsed.schema_type, 40)) ? str(parsed.schema_type, 40) : "Product",
      // Derivados de dados reais da loja — não gerados pelo modelo.
      canonical_url: canonicalUrl,
      checkout_url: checkoutUrl,
      languages: ["pt"],
      countries: ["PT"],
    },
  },
  };
}
