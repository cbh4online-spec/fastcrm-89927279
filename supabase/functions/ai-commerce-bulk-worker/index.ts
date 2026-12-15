/**
 * ai-commerce-bulk-worker — «Completar fichas» no servidor.
 *
 * Chamado de minuto a minuto pelo agendador interno (pg_cron, x-cron-secret) só
 * quando há uma tarefa em curso em ai_commerce_bulk_jobs (criada pelo gestor com
 * ai_commerce_bulk_start). Em cada execução trata produtos em falta durante cerca
 * de um minuto, vários em paralelo, com o mesmo resultado do botão
 * «Preencher com IA (AI Commerce)» seguido de Guardar:
 *   1. Pesquisa pelo código (ai-product-assistant, modo sku-search) quando falta o
 *      nome real, a descrição ou as especificações; só preenche campos vazios.
 *   2. Conteúdo AI Commerce (_shared/ai-commerce/autofillCore.ts, o mesmo do botão).
 *   3. Grava com buildButtonParityUpdate (_shared/ai-commerce/buttonParity.ts) e
 *      marca o produto em product_ai_commerce.ai_last_validation.
 *
 * Também aceita {action:"kick", workspaceId} com a sessão de um membro do workspace
 * (o cartão «Completar no servidor» usa-o ao arrancar e quando o agendador está
 * parado há mais de 2 minutos): só avança a tarefa já em curso desse workspace.
 *
 * Cada produto é reservado por ai_commerce_bulk_claim (SKIP LOCKED), por isso
 * execuções sobrepostas nunca tratam o mesmo produto; no máximo 3 tentativas.
 * Nunca escreve preços, stock ou EAN; o MPN só recebe o SKU quando está vazio.
 * Todas as leituras e escritas ficam presas ao workspace da tarefa.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { AUTOFILL_PRODUCT_COLUMNS, generateAICommerceSuggestion } from "../_shared/ai-commerce/autofillCore.ts";
import {
  buildButtonParityUpdate,
  buildEditParityPatch,
  needsCodeSearch,
  type ButtonParitySuggestion,
  type CategoryRef,
  type CodeSearchResult,
  type ProductSnapshot,
} from "../_shared/ai-commerce/buttonParity.ts";

const SECRET_KEY = "ai_commerce_bulk_cron_secret";
/** Deixa de reservar produtos novos ao fim deste tempo (os que estão a meio terminam). */
const CLAIM_BUDGET_MS = 55_000;
/** Cada pedido à IA ou à pesquisa tem de responder dentro deste tempo. */
const REQUEST_TIMEOUT_MS = 45_000;

const PRODUCT_COLUMNS =
  "id, workspace_id, name, sku, category, short_description, commercial_description, target_audience, problem_solved, seo_title, seo_description, main_benefits, features, use_cases, schema_type, brand, manufacturer, model, warranty_months, warranty_type, specifications, mpn";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Job {
  id: string;
  workspace_id: string;
  base_url: string | null;
  concurrency: number;
}

type Outcome = { kind: "done" } | { kind: "error"; message: string } | { kind: "retry"; message: string };

class RateLimited extends Error {}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label}: sem resposta em ${ms / 1000} s`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

/** Planos que incluem chamadas «light» (ver _shared/ai-gate.ts). */
const LIGHT_INCLUDED = new Set(["basic", "growth", "pro", "agency"]);

/**
 * Mesma regra de bloqueio do aiGate, sem gastar uma chamada: plano «free» ou
 * chamadas incluídas esgotadas → para. Sem plano registado, segue como o botão.
 */
// deno-lint-ignore no-explicit-any
async function workspaceQuotaAvailable(admin: any, workspaceId: string): Promise<boolean> {
  const { data: plan } = await admin
    .from("workspace_plans")
    .select("plan, calls_included, calls_used")
    .eq("workspace_id", workspaceId)
    .eq("status", "active")
    .maybeSingle();
  if (!plan) return true;
  if (plan.plan === "free") return false;
  if (LIGHT_INCLUDED.has(plan.plan) && Number(plan.calls_used) >= Number(plan.calls_included)) return false;
  return true;
}

// deno-lint-ignore no-explicit-any
async function processProduct(admin: any, job: Job, productId: string, categories: CategoryRef[]): Promise<Outcome> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // 1.º passo, igual ao da edição: pesquisa pelo código (opcional).
  const { data: before } = await admin
    .from("products")
    .select("name, sku, short_description, category, specifications")
    .eq("id", productId)
    .eq("workspace_id", job.workspace_id)
    .maybeSingle();
  if (!before) return { kind: "error", message: "Produto não encontrado" };

  const snapshot = before as ProductSnapshot;
  if (needsCodeSearch(snapshot)) {
    try {
      const res = await withTimeout(
        fetch(`${supabaseUrl}/functions/v1/ai-product-assistant`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${serviceKey}` },
          body: JSON.stringify({ mode: "sku-search", sku: String(snapshot.sku).trim(), workspaceId: job.workspace_id }),
        }),
        REQUEST_TIMEOUT_MS,
        "Pesquisa pelo código",
      );
      if (res.status === 429) throw new RateLimited("Limite de pedidos na pesquisa pelo código");
      const found = res.ok ? ((await res.json()) as { success?: boolean; data?: CodeSearchResult; error?: string }) : null;
      // quota_exceeded na pesquisa: segue sem ela, como no browser; o plano esgotado é
      // verificado antes de cada produto (workspaceQuotaAvailable).
      if (found?.success && found.data) {
        const codePatch = buildEditParityPatch(snapshot, found.data, null);
        // A categoria vem do «Preencher com IA», só de entre as existentes.
        delete codePatch.category;
        if (Object.keys(codePatch).length > 0) {
          await admin.from("products").update(codePatch).eq("id", productId).eq("workspace_id", job.workspace_id);
        }
      }
    } catch (e) {
      if (e instanceof RateLimited) throw e;
      // A pesquisa pelo código é opcional: sem resultado, segue para o preenchimento.
    }
  }

  // 2.º passo: o mesmo conteúdo que o botão «Preencher com IA (AI Commerce)».
  const { data: facts } = await admin
    .from("products")
    .select(AUTOFILL_PRODUCT_COLUMNS)
    .eq("id", productId)
    .eq("workspace_id", job.workspace_id)
    .maybeSingle();
  if (!facts) return { kind: "error", message: "Produto não encontrado" };

  const result = await withTimeout(
    generateAICommerceSuggestion(admin, facts as Record<string, unknown>, job.base_url),
    REQUEST_TIMEOUT_MS,
    "Preencher com IA",
  );
  const code = result.body.error as string | undefined;
  if (result.status === 429 || code === "rate_limited") throw new RateLimited("Limite de pedidos da IA");
  if (code === "no_credits") return { kind: "retry", message: "Sem créditos de IA" };
  const suggestion = result.body.suggestion as (ButtonParitySuggestion & Record<string, unknown>) | undefined;
  if (code || !suggestion) return { kind: "error", message: code ? `IA: ${code}` : "Falha ao gerar conteúdo" };

  // 3.º passo: gravar como o botão seguido de Guardar.
  const { data: current } = await admin
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("id", productId)
    .eq("workspace_id", job.workspace_id)
    .maybeSingle();
  if (!current) return { kind: "error", message: "Produto indisponível" };

  const update = buildButtonParityUpdate(current as ProductSnapshot & { mpn?: string | null }, suggestion, categories);
  if (Object.keys(update).length > 0) {
    const { error } = await admin.from("products").update(update).eq("id", productId).eq("workspace_id", job.workspace_id);
    if (error) return { kind: "error", message: error.message };
  }

  const { error: aiError } = await admin.from("product_ai_commerce").upsert(
    {
      workspace_id: job.workspace_id,
      product_id: productId,
      ai_commerce_enabled: true,
      ai_title: suggestion.ai_title || null,
      ai_category: suggestion.ai_category || null,
      ai_short_description: suggestion.ai_short_description || null,
      ai_long_description: suggestion.ai_long_description || null,
      ai_target_audience: suggestion.ai_target_audience || null,
      ai_problem_solved: suggestion.ai_problem_solved || null,
      ai_use_cases: suggestion.ai_use_cases,
      ai_key_features: suggestion.ai_key_features,
      ai_keywords: suggestion.ai_keywords,
      ai_recommendation_context: suggestion.ai_recommendation_context || null,
      ai_exclusions: suggestion.ai_exclusions || null,
      ai_faq: suggestion.ai_faq,
      ai_last_validation: new Date().toISOString(),
    },
    { onConflict: "product_id" },
  );
  if (aiError) return { kind: "error", message: aiError.message };

  return { kind: "done" };
}

// deno-lint-ignore no-explicit-any
async function runJob(admin: any, job: Job, startedAt: number) {
  const { data: categoryRows } = await admin
    .from("product_categories")
    .select("id, name")
    .eq("workspace_id", job.workspace_id);
  const categories = (categoryRows ?? []) as CategoryRef[];

  let stop = false;
  let done = 0;
  let failed = 0;

  const worker = async () => {
    while (!stop && Date.now() - startedAt < CLAIM_BUDGET_MS) {
      const { data: claimed, error } = await admin.rpc("ai_commerce_bulk_claim", { p_job: job.id, p_limit: 1 });
      const row = !error && Array.isArray(claimed) ? (claimed[0] as { product_id?: string; claim_token?: string } | undefined) : undefined;
      const productId = row?.product_id;
      const token = row?.claim_token;
      if (!productId || !token) return;

      // Trabalho sem ninguém a ver: confirma a cada produto que o plano de IA do workspace
      // ainda tem chamadas disponíveis (a mesma regra do aiGate) e para quando acabar.
      if (!(await workspaceQuotaAvailable(admin, job.workspace_id))) {
        stop = true;
        await admin.rpc("ai_commerce_bulk_record", {
          p_job: job.id, p_product: productId, p_token: token, p_outcome: "retry",
          p_error: "Sem chamadas de IA disponíveis no plano do workspace",
        });
        await admin.from("ai_commerce_bulk_jobs")
          .update({ last_error: "Sem chamadas de IA disponíveis no plano do workspace", updated_at: new Date().toISOString() })
          .eq("id", job.id);
        return;
      }

      let outcome: Outcome;
      try {
        outcome = await processProduct(admin, job, productId, categories);
      } catch (e) {
        if (e instanceof RateLimited) {
          stop = true; // abranda: as outras tarefas terminam e a próxima execução retoma
          outcome = { kind: "retry", message: e.message };
        } else {
          outcome = { kind: "error", message: e instanceof Error ? e.message : "Erro inesperado" };
        }
      }
      if (outcome.kind === "retry" && outcome.message.startsWith("Sem ")) stop = true;

      await admin.rpc("ai_commerce_bulk_record", {
        p_job: job.id,
        p_product: productId,
        p_token: token,
        p_outcome: outcome.kind,
        p_error: outcome.kind === "done" ? null : outcome.message,
      });
      if (outcome.kind === "done") done += 1;
      if (outcome.kind === "error") failed += 1;
    }
  };

  const concurrency = Math.max(1, Math.min(30, job.concurrency || 12));
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  await admin.rpc("ai_commerce_bulk_maybe_finish", { p_job: job.id });
  console.log(`[ai-commerce-bulk] job ${job.id}: ${done} gravados, ${failed} falhas`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const body = (await req.json().catch(() => ({}))) as { action?: string; workspaceId?: string };
  let jobsQuery = admin
    .from("ai_commerce_bulk_jobs")
    .select("id, workspace_id, base_url, concurrency")
    .eq("status", "running");

  const cronSecret = req.headers.get("x-cron-secret") ?? "";
  if (cronSecret) {
    // Agendador interno (segredo guardado em _cron_config): trata todas as tarefas em curso.
    const { data: cfg } = await admin.from("_cron_config").select("value").eq("key", SECRET_KEY).maybeSingle();
    if (!cfg?.value || cfg.value !== cronSecret) return json({ error: "forbidden" }, 403);
  } else {
    // «kick» pela app: um membro do workspace pede para avançar já a tarefa em curso
    // desse workspace (não cria nem altera tarefas; só a mesma execução do agendador).
    const authHeader = req.headers.get("Authorization") ?? "";
    const workspaceId = String(body.workspaceId ?? "");
    if (body.action !== "kick" || !authHeader.startsWith("Bearer ") || !UUID.test(workspaceId)) {
      return json({ error: "forbidden" }, 403);
    }
    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { error: accessError } = await userClient.rpc("ai_commerce_bulk_status", { p_workspace: workspaceId });
    if (accessError) return json({ error: "forbidden" }, 403);
    jobsQuery = jobsQuery.eq("workspace_id", workspaceId);
  }

  const { data: jobs, error: jobsError } = await jobsQuery;
  if (jobsError) return json({ error: "jobs_unavailable", detail: jobsError.message }, 500);
  if (!jobs || jobs.length === 0) return json({ ok: true, jobs: 0 });

  // Sem sobreposição desnecessária: se o agendador tratou a tarefa há menos de 50 s, o «kick» não faz nada.
  if (!cronSecret) {
    const { data: fresh } = await admin
      .from("ai_commerce_bulk_jobs")
      .select("last_tick_at")
      .eq("id", (jobs as Job[])[0].id)
      .maybeSingle();
    const last = fresh?.last_tick_at ? new Date(fresh.last_tick_at as string).getTime() : 0;
    if (Date.now() - last < 50_000) return json({ ok: true, jobs: jobs.length, skipped: "recent_tick" });
  }

  const startedAt = Date.now();
  const work = Promise.all((jobs as Job[]).map((job) => runJob(admin, job, startedAt))).catch((e) =>
    console.error("[ai-commerce-bulk] erro:", e instanceof Error ? e.message : e),
  );

  // Responde já e continua o trabalho em segundo plano.
  // @ts-ignore — EdgeRuntime existe no runtime das Edge Functions
  if (typeof EdgeRuntime !== "undefined" && EdgeRuntime?.waitUntil) {
    // @ts-ignore
    EdgeRuntime.waitUntil(work);
    return json({ ok: true, jobs: jobs.length }, 202);
  }
  await work;
  return json({ ok: true, jobs: jobs.length });
});
