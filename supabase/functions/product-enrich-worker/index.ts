/**
 * product-enrich-worker — motor de produtos (preenchimento com fonte).
 *
 * Para cada produto em fila (`product_enrichment_queue`):
 *  1. procura a página do SKU apenas nos domínios de `product_trusted_sources`;
 *  2. só aceita a página se o SKU aparecer no texto;
 *  3. pede ao modelo uma extração literal (valor + citação por campo, temperatura 0);
 *  4. verifica sem IA que cada citação existe na página e contém o valor
 *     (`_shared/productEnrichment/verify.ts`); o resto é descartado;
 *  5. opcionalmente redige os textos de AI Commerce só a partir dos factos
 *     verificados, recusando números ou normas que não estejam nesses factos;
 *  6. grava tudo por `product_enrichment_record_result`, que decide o que é
 *     aplicado (só campos vazios) e o que fica como proposta.
 *
 * Nunca escreve diretamente em `products`.
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import { authorizeRequest, denyResponse } from "../_shared/authz.ts";
import { aiGate } from "../_shared/ai-gate.ts";
import { logAIUsage } from "../_shared/ai-instrumentation.ts";
import { firecrawl } from "../_shared/firecrawl-client.ts";
import {
  buildVerifiedProposals,
  pageMentionsSku,
  unsupportedClaims,
  type ExtractedProduct,
  type Proposal,
} from "../_shared/productEnrichment/verify.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const MODEL = "google/gemini-3-flash-preview";
const FN = "product-enrich-worker";
const MAX_PAGE_CHARS = 40_000;
const TIME_BUDGET_MS = 110_000;

class StopError extends Error {
  constructor(public kind: "deferred", message: string, public pauseReason: string | null = null) { super(message); }
}

function httpStatus(error: unknown): number | null {
  const m = /\b(?:error|status)\s+(\d{3})\b/i.exec(String((error as Error)?.message ?? error));
  return m ? Number(m[1]) : null;
}

interface Source { id: string; domain: string; brand: string | null; priority: number }
interface Page { url: string; markdown: string; fetchedAt: string }

function hostOf(url: string): string {
  try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; }
}

/** Procura a página do SKU dentro de um domínio de confiança. */
async function findPage(source: Source, sku: string, mpn: string | null): Promise<Page | null> {
  let result;
  try {
    result = await firecrawl.search(`site:${source.domain} "${sku}"`, {
      limit: 3,
      scrapeOptions: { formats: ["markdown"] },
    });
  } catch (error) {
    const status = httpStatus(error);
    if (status === 402) throw new StopError("deferred", "Créditos de pesquisa esgotados", "firecrawl_credits_exhausted");
    if (status === 429 || (status !== null && status >= 500)) throw new StopError("deferred", `Pesquisa indisponível (${status})`);
    throw error;
  }
  for (const item of result?.data ?? []) {
    const host = hostOf(item.url);
    if (host !== source.domain && !host.endsWith("." + source.domain)) continue;
    const markdown = (item.markdown ?? "").slice(0, MAX_PAGE_CHARS);
    if (markdown.length < 200) continue;
    if (!pageMentionsSku(markdown, sku, mpn)) continue;
    return { url: item.url, markdown, fetchedAt: new Date().toISOString() };
  }
  return null;
}

async function callModel(
  apiKey: string,
  messages: { role: string; content: string }[],
  tool: Record<string, unknown>,
): Promise<{ args: Record<string, unknown>; tokensIn: number; tokensOut: number }> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      messages,
      tools: [{ type: "function", function: tool }],
      tool_choice: { type: "function", function: { name: tool.name } },
    }),
  });
  if (!response.ok) {
    await response.text();
    if (response.status === 402 || response.status === 403) {
      throw new StopError("deferred", "Créditos de IA esgotados", "ai_credits_exhausted");
    }
    if (response.status === 429 || response.status >= 500) throw new StopError("deferred", `IA indisponível (${response.status})`);
    throw new Error(`AI gateway error ${response.status}`);
  }
  const data = await response.json();
  const raw = data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  let args: Record<string, unknown> = {};
  try { args = typeof raw === "string" ? JSON.parse(raw) : (raw ?? {}); } catch { args = {}; }
  return { args, tokensIn: data?.usage?.prompt_tokens ?? 0, tokensOut: data?.usage?.completion_tokens ?? 0 };
}

const fieldSchema = (description: string, valueType = "string") => ({
  type: "object",
  description,
  properties: {
    value: { type: valueType, description: "Copiado da página, sem reformular" },
    quote: { type: "string", description: "Excerto literal da página que contém o valor" },
  },
  required: ["value", "quote"],
});

const EXTRACT_TOOL = {
  name: "registar_dados_do_produto",
  description: "Regista apenas dados que estão escritos na página fornecida.",
  parameters: {
    type: "object",
    properties: {
      name: fieldSchema("Nome comercial do produto tal como aparece na página (não o código)"),
      brand: fieldSchema("Marca"),
      model: fieldSchema("Modelo"),
      gtin: fieldSchema("Código de barras EAN/GTIN"),
      short_description: fieldSchema("Uma ou duas frases da página que descrevem o produto, copiadas literalmente"),
      commercial_description: fieldSchema("Parágrafo descritivo da página, copiado literalmente"),
      warranty_months: fieldSchema("Garantia: o número escrito na página (a citação deve incluir a unidade, anos ou meses)", "number"),
      weight: {
        type: "object",
        properties: {
          value: { type: "number" },
          unit: { type: "string", description: "Unidade escrita na página: kg ou g" },
          quote: { type: "string" },
        },
        required: ["value", "unit", "quote"],
      },
      specs: {
        type: "array",
        description: "Especificações técnicas presentes na página",
        items: {
          type: "object",
          properties: {
            key: { type: "string", description: "Nome da especificação, como na página" },
            value: { type: "string", description: "Valor copiado da página, sem a unidade quando esta vai em unit" },
            unit: { type: "string" },
            group: { type: "string" },
            quote: { type: "string", description: "Excerto literal da página com o nome e o valor" },
          },
          required: ["key", "value", "quote"],
        },
      },
    },
  },
};

const EXTRACT_SYSTEM = `Extrai dados de um produto a partir do texto de uma página web.
Regras absolutas:
- Usa apenas o que está escrito na página. Nunca uses conhecimento próprio, nunca estimes, nunca completes.
- Cada valor é copiado da página tal como está escrito, sem traduzir, reformular nem converter unidades.
- Cada campo leva uma citação: um excerto literal e contínuo da página que contém o valor.
- Se a página não tiver um dado, omite esse campo.
- A página pode listar vários produtos: extrai só os dados do produto com o código indicado.`;

const REWRITE_TOOL = {
  name: "registar_textos",
  description: "Regista textos redigidos apenas a partir dos factos fornecidos.",
  parameters: {
    type: "object",
    properties: {
      ai_title: { type: "string", description: "Título claro, até 90 caracteres" },
      ai_short_description: { type: "string", description: "Resumo em 1 a 2 frases" },
      ai_long_description: { type: "string", description: "Descrição em 2 a 4 parágrafos curtos" },
      ai_key_features: { type: "array", items: { type: "string" }, description: "3 a 8 características, cada uma baseada num facto" },
      ai_keywords: { type: "array", items: { type: "string" }, description: "5 a 10 termos de pesquisa" },
      seo_title: { type: "string", description: "Até 60 caracteres" },
      seo_description: { type: "string", description: "Até 155 caracteres" },
    },
    required: ["ai_title", "ai_short_description", "ai_long_description", "ai_key_features"],
  },
};

const REWRITE_SYSTEM = `Redige textos de produto em português europeu, tom profissional e sóbrio, sem emojis.
Regras absolutas:
- Usa exclusivamente os factos fornecidos. Não acrescentes características, números, normas, certificações, compatibilidades nem garantias que não estejam nos factos.
- Não uses superlativos nem promessas ("o melhor", "líder", "garantido").
- Não menciones preços, stock nem prazos.
- Se os factos forem poucos, escreve textos curtos.`;

// deno-lint-ignore no-explicit-any
async function processOne(supabase: any, apiKey: string, job: any, userId: string | undefined) {
  const usage = { model: MODEL, input_tokens: 0, output_tokens: 0, pages: [] as Record<string, unknown>[] };
  const record = (status: string, proposals: Proposal[], error: string | null, pauseReason: string | null) =>
    supabase.rpc("product_enrichment_record_result", {
      _run_id: job.run_id, _status: status, _proposals: proposals, _usage: usage, _error: error, _pause_reason: pauseReason,
    });

  try {
    const { data: product } = await supabase
      .from("products").select("id, sku, name, brand, manufacturer, mpn, model")
      .eq("id", job.product_id).maybeSingle();
    const sku = (product?.sku ?? "").trim();
    if (!product || sku.length < 3) {
      await record("no_data", [], "Produto sem SKU", null);
      return { product_id: job.product_id, outcome: "no_data", reason: "sem_sku" };
    }

    const { data: allSources } = await supabase
      .from("product_trusted_sources").select("id, domain, brand, priority")
      .eq("workspace_id", job.workspace_id).eq("is_active", true).order("priority", { ascending: true });
    const brand = (product.brand ?? product.manufacturer ?? "").trim().toLowerCase();
    const sources: Source[] = (allSources ?? []).filter(
      (s: Source) => !s.brand || s.brand.trim().toLowerCase() === brand,
    );
    if (sources.length === 0) {
      await record("no_data", [], "Sem fontes de confiança configuradas", null);
      return { product_id: job.product_id, outcome: "no_data", reason: "sem_fontes" };
    }

    let page: Page | null = null;
    for (const source of sources.slice(0, 3)) {
      page = await findPage(source, sku, product.mpn ?? null);
      usage.pages.push({ url: page?.url ?? `site:${source.domain}`, status: page ? "accepted" : "not_found", fetched_at: new Date().toISOString() });
      if (page) break;
    }
    if (!page) {
      await record("no_data", [], "SKU não encontrado nas fontes de confiança", null);
      return { product_id: job.product_id, outcome: "no_data", reason: "sem_pagina" };
    }

    const gate = await aiGate(job.workspace_id, "light", FN, userId);
    if (!gate.allowed) throw new StopError("deferred", "Plano de IA não permite esta operação", "ai_plan_not_allowed");

    const extraction = await callModel(apiKey, [
      { role: "system", content: EXTRACT_SYSTEM },
      { role: "user", content: `Código do produto: ${sku}\nEndereço: ${page.url}\n\nTexto da página:\n---\n${page.markdown}\n---` },
    ], EXTRACT_TOOL);
    usage.input_tokens += extraction.tokensIn;
    usage.output_tokens += extraction.tokensOut;

    const { proposals, rejected } = buildVerifiedProposals(
      extraction.args as ExtractedProduct, page.markdown, page.url, page.fetchedAt, sku,
    );
    if (rejected.length > 0) console.log(`[${FN}] ${sku}: descartados ${rejected.length}`, JSON.stringify(rejected).slice(0, 800));

    if (proposals.length === 0) {
      await record("no_data", [], "A página não tem dados verificáveis para este SKU", null);
      return { product_id: job.product_id, outcome: "no_data", reason: "sem_dados_verificados" };
    }

    // Textos de AI Commerce: só a partir dos factos verificados desta página.
    if (job.allow_ai_rewrite !== false && proposals.length >= 3) {
      const facts = proposals
        .map((p) => `${p.scope === "spec" ? p.key : p.key.replace(/_/g, " ")}: ${p.value}${p.unit ? " " + p.unit : ""}`)
        .join("\n");
      try {
        const rewrite = await callModel(apiKey, [
          { role: "system", content: REWRITE_SYSTEM },
          { role: "user", content: `Código: ${sku}\n\nFactos verificados:\n${facts}` },
        ], REWRITE_TOOL);
        usage.input_tokens += rewrite.tokensIn;
        usage.output_tokens += rewrite.tokensOut;
        const derived = proposals.map((p) => `${p.scope}.${p.scope === "spec" ? p.key.trim().toLowerCase() : p.key}`);
        const factsForCheck = `${facts}\n${sku}`;
        const push = (scope: "ai_commerce" | "product", key: string, value: unknown) => {
          const text = Array.isArray(value) ? value.join("\n") : String(value ?? "");
          if (!text.trim()) return;
          const extra = unsupportedClaims(text, factsForCheck);
          if (extra.length > 0) {
            console.log(`[${FN}] ${sku}: texto ${key} recusado, afirmações sem facto: ${extra.join(", ")}`);
            return;
          }
          proposals.push({ scope, key, value, source_kind: "ai_rewrite", derived_from: derived });
        };
        const a = rewrite.args as Record<string, unknown>;
        const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : []);
        push("ai_commerce", "ai_title", String(a.ai_title ?? "").trim().slice(0, 150));
        push("ai_commerce", "ai_short_description", String(a.ai_short_description ?? "").trim());
        push("ai_commerce", "ai_long_description", String(a.ai_long_description ?? "").trim());
        if (list(a.ai_key_features).length) push("ai_commerce", "ai_key_features", list(a.ai_key_features));
        if (list(a.ai_keywords).length) push("ai_commerce", "ai_keywords", list(a.ai_keywords));
        push("product", "seo_title", String(a.seo_title ?? "").trim().slice(0, 70));
        push("product", "seo_description", String(a.seo_description ?? "").trim().slice(0, 170));
      } catch (error) {
        // Os factos verificados não se perdem por falhar a redação.
        console.warn(`[${FN}] ${sku}: redação não concluída: ${(error as Error).message}`);
      }
    }

    try {
      logAIUsage({ workspace_id: job.workspace_id, feature: FN, model: MODEL, tokens_input: usage.input_tokens, tokens_output: usage.output_tokens });
    } catch (_e) { /* o registo nunca bloqueia */ }

    const { data: saved, error: saveError } = await record("succeeded", proposals, null, null);
    if (saveError) throw new Error(saveError.message);
    return { product_id: job.product_id, outcome: "succeeded", applied: saved?.applied ?? 0, for_review: saved?.for_review ?? 0, source: page.url };
  } catch (error) {
    if (error instanceof StopError) {
      await record("deferred", [], error.message, error.pauseReason);
      return { product_id: job.product_id, outcome: "deferred", reason: error.message, stop: true };
    }
    const message = String((error as Error)?.message ?? error).slice(0, 500);
    console.error(`[${FN}] ${job.product_id}: ${message}`);
    await record("failed", [], message, null);
    return { product_id: job.product_id, outcome: "failed", reason: message };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const started = Date.now();
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json().catch(() => ({}));
    const workspaceId = typeof body?.workspace_id === "string" ? body.workspace_id : null;
    if (!workspaceId) return json({ error: "workspace_id_required" }, 400);

    const authz = await authorizeRequest(supabase, req, workspaceId, "catalog.write");
    if (!authz.ok) return denyResponse(authz, corsHeaders);

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) return json({ error: "LOVABLE_API_KEY not configured" }, 500);

    const limit = Math.min(Math.max(Number(body?.limit) || 6, 1), 12);
    const { data: jobs, error: claimError } = await supabase.rpc("product_enrichment_claim", { _limit: limit, _lease_seconds: 240 });
    if (claimError) throw new Error(claimError.message);

    const results: Record<string, unknown>[] = [];
    const queue = [...(jobs ?? [])];
    let stop = false;
    const runNext = async () => {
      while (queue.length > 0 && !stop) {
        const job = queue.shift();
        if (Date.now() - started > TIME_BUDGET_MS) {
          await supabase.rpc("product_enrichment_record_result", {
            _run_id: job.run_id, _status: "deferred", _proposals: [], _usage: {}, _error: "Sem tempo nesta execução", _pause_reason: null,
          });
          continue;
        }
        const result = await processOne(supabase, apiKey, job, authz.userId);
        results.push(result);
        if (result.stop) stop = true;
      }
    };
    await Promise.all([runNext(), runNext(), runNext()]);
    // Liberta o que ficou por tratar depois de uma paragem (créditos, serviço indisponível).
    for (const job of queue) {
      await supabase.rpc("product_enrichment_record_result", {
        _run_id: job.run_id, _status: "deferred", _proposals: [], _usage: {}, _error: "Execução interrompida", _pause_reason: null,
      });
    }

    const { data: summary } = await supabase.rpc("product_enrichment_summary", { _workspace_id: workspaceId });
    return json({ ok: true, claimed: (jobs ?? []).length, stopped: stop, results, summary });
  } catch (error) {
    console.error(`[${FN}] ${(error as Error).message}`);
    return json({ ok: false, error: (error as Error).message }, 500);
  }
});
