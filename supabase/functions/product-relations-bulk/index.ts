/**
 * product-relations-bulk — «Gerir relações em massa» (Produtos → ⋯).
 *
 * Pedidos (POST JSON):
 *  - gestor do workspace (sessão do utilizador):
 *      { action: "start", workspace_id, kind: "supplier_feed" | "ai", dry_run?, feed_id?, incremental?,
 *        scope?: { category_ids?: string[], published_only?: boolean, reanalyse?: boolean } }
 *        → cria uma execução (ou simulação, com dry_run) e devolve o id; o trabalho corre em segundo plano;
 *      { action: "cancel", run_id }
 *  - agendador (pg_cron com x-cron-secret, ou o agendador gerido com a chave service role): { action: "tick" }
 *        → avança as execuções de IA em curso (~50 s por chamada).
 *
 * Regras (supabase/functions/_shared/productRelationsBulk.ts):
 *  - Fornecedor: related_products do feed (Visiotech Connect) ligado por SKU exato no MESMO workspace;
 *    sincronização incremental por hash de SKU (product_relation_feed_state); só as pendentes do
 *    fornecedor que saíram do feed podem ser retiradas.
 *  - IA: candidatos escolhidos em todo o catálogo (sem o limite antigo de 120), modelo só através da
 *    porta única de LLMs (_shared/llm-gateway.ts, tarefa «product-relations-bulk», quota «light» por
 *    produto); sugestões validadas contra os sinais reais; compatível/obrigatório exigem documentação.
 *  - Tudo entra pendente (is_active=false); manuais, aprovadas e rejeitadas nunca mudam; um par já
 *    existente nunca é recriado.
 * O URL do feed pode conter credenciais: nunca é registado nem devolvido.
 */
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { CsvStreamParser, detectDelimiter } from "../_shared/supplierImageRecovery.ts";
import {
  AIQuotaDeniedError, LLMProviderError, LLMRefusalError, LLMValidationError, runLLMTask, type LLMTaskSpec,
} from "../_shared/llm-gateway.ts";
import {
  AI_MAX_SUGGESTIONS, AI_PROMPT_VERSION, AI_SYSTEM_PROMPT, AI_TOOL, AI_BULK_SOURCE, SUPPLIER_SOURCE,
  buildAIPromptInput, buildAIUserMessage, indexCatalogBySku, pairKey, parseAIOutput, planSupplierRelations,
  rankCandidates, skuKey, stripHtml, supplierRowFromCsv, validateAISuggestions,
  type AICatalogProduct, type AIPromptInput, type AISuggestionRaw, type CatalogRef, type ExistingRelation,
  type PlannedRelation, type SupplierRelationRow,
} from "../_shared/productRelationsBulk.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SECRET_KEY = "product_relations_bulk_cron_secret";
const MAX_CHARS = 250 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 180_000;
const TICK_BUDGET_MS = 50_000;
const AI_CONCURRENCY = 5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Admin = SupabaseClient;

interface Run {
  id: string;
  workspace_id: string;
  kind: "supplier_feed" | "ai";
  dry_run: boolean;
  status: string;
  scope: { category_ids?: string[]; published_only?: boolean; reanalyse?: boolean } | null;
  feed_id: string | null;
  incremental: boolean;
  created_by: string | null;
}

function background(work: Promise<unknown>) {
  const guarded = work.catch((e) => console.error("[product-relations-bulk]", e instanceof Error ? e.message : e));
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(guarded);
}

async function updateRun(admin: Admin, id: string, patch: Record<string, unknown>) {
  await admin.from("product_relation_runs").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
}

/** Lê uma tabela inteira em blocos de 1000 (a API devolve no máximo 1000 linhas). */
async function readAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

async function scopeProductIds(admin: Admin, run: Run): Promise<Set<string> | null> {
  const cats = run.scope?.category_ids ?? [];
  if (!cats.length && !run.scope?.published_only) return null;
  let catIds: string[] | null = null;
  if (cats.length) {
    const { data, error } = await admin.rpc("prb_category_tree", { p_workspace: run.workspace_id, p_category_ids: cats });
    if (error) throw new Error(error.message);
    catIds = ((data ?? []) as { id: string }[]).map((r) => r.id);
    if (!catIds.length) return new Set();
  }
  const rows = await readAll<{ id: string; store_category_id: string | null; store_published: boolean | null }>((a, b) =>
    admin.from("products").select("id, store_category_id, store_published").eq("workspace_id", run.workspace_id).order("id").range(a, b));
  const allowed = catIds ? new Set(catIds) : null;
  return new Set(rows.filter((p) => (!allowed || (p.store_category_id && allowed.has(p.store_category_id))) && (!run.scope?.published_only || p.store_published)).map((p) => p.id));
}

async function existingRelations(admin: Admin, workspaceId: string): Promise<ExistingRelation[]> {
  return await readAll<ExistingRelation>((a, b) =>
    admin.from("product_relations")
      .select("source_product_id, target_product_id, relation_type, source, validation_status")
      .eq("workspace_id", workspaceId).order("id").range(a, b));
}

// ── Fonte 1: fornecedor ──────────────────────────────────────────────────────

function decoderLabel(encoding: string | null | undefined): string {
  const value = (encoding || "utf-8").toLowerCase();
  return ["iso-8859-1", "latin1", "windows-1252"].includes(value) ? "windows-1252" : "utf-8";
}

async function readSupplierRows(feed: { feed_url: string; csv_encoding: string | null }): Promise<SupplierRelationRow[]> {
  if (!/^https?:\/\//i.test(feed.feed_url)) throw new Error("O endereço do feed não é válido.");
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    try {
      const res = await fetch(feed.feed_url, { signal: controller.signal });
      if (!res.ok || !res.body) throw new Error(`O fornecedor respondeu ${res.status} ao pedir o catálogo.`);
      const stream = res.body.pipeThrough(new TextDecoderStream(decoderLabel(feed.csv_encoding)));
      const rows: SupplierRelationRow[] = [];
      let headers: string[] | null = null;
      let parser: CsvStreamParser | null = null;
      let pending = "";
      let chars = 0;
      const onRow = (cells: string[]) => {
        if (!headers) {
          headers = cells.map((h) => h.replace(/^﻿/, "").trim());
          if (!headers.includes("name") || !headers.includes("related_products")) {
            throw new Error("O feed não tem as colunas «name» e «related_products» (formato Visiotech Connect).");
          }
          return;
        }
        const row: Record<string, string> = {};
        headers.forEach((h, i) => (row[h] = cells[i] ?? ""));
        const item = supplierRowFromCsv(row);
        if (item) rows.push(item);
      };
      for await (const text of stream) {
        chars += text.length;
        if (chars > MAX_CHARS) throw new Error("O catálogo excede 250 MB.");
        if (!parser) {
          pending += text;
          const nl = pending.indexOf("\n");
          if (nl < 0 && pending.length < 64 * 1024) continue;
          parser = new CsvStreamParser(detectDelimiter(pending.slice(0, nl < 0 ? undefined : nl)), onRow);
          parser.push(pending);
          pending = "";
        } else {
          parser.push(text);
        }
      }
      if (!parser && pending) {
        parser = new CsvStreamParser(detectDelimiter(pending), onRow);
        parser.push(pending);
      }
      parser?.end();
      if (!rows.length) throw new Error("O feed não tem linhas.");
      return rows;
    } catch (e) {
      lastError = e;
      console.warn(`[product-relations-bulk] descarga ${attempt}/3 falhou:`, e instanceof Error ? e.message : e);
      if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 5000));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Não foi possível ler o feed.");
}

async function runSupplier(admin: Admin, run: Run) {
  try {
    const { data: feed } = await admin
      .from("supplier_feeds")
      .select("id, workspace_id, feed_name, feed_url, csv_encoding")
      .eq("id", run.feed_id!)
      .eq("workspace_id", run.workspace_id)
      .maybeSingle();
    if (!feed) throw new Error("Feed do fornecedor não encontrado neste workspace.");
    const supplierName = (feed.feed_name || "Fornecedor").trim();

    const rows = await readSupplierRows(feed);
    await updateRun(admin, run.id, { total: rows.filter((r) => r.related.length).length });

    const products = await readAll<{ id: string; sku: string | null; status: string | null; base_price: number | null; store_category_id: string | null }>((a, b) =>
      admin.from("products").select("id, sku, status, base_price, store_category_id").eq("workspace_id", run.workspace_id).order("id").range(a, b));
    const catalog = indexCatalogBySku(products.map((p): CatalogRef => ({ id: p.id, sku: p.sku, status: p.status, price: p.base_price, categoryId: p.store_category_id })));
    const existing = await existingRelations(admin, run.workspace_id);
    const scope = await scopeProductIds(admin, run);

    let previousHashes: Map<string, string> | null = null;
    if (run.incremental) {
      // Também na simulação, para mostrar o que uma sincronização incremental faria.
      const state = await readAll<{ sku_key: string; related_hash: string }>((a, b) =>
        admin.from("product_relation_feed_state").select("sku_key, related_hash").eq("feed_id", feed.id).order("sku_key").range(a, b));
      previousHashes = new Map(state.map((s) => [s.sku_key, s.related_hash]));
    }

    const plan = planSupplierRelations({ rows, catalog, existing, supplierName, previousHashes, scopeProductIds: scope });
    const byCategory = categoryBreakdown(plan.relations, products);
    const summary = {
      supplier: supplierName,
      stats: plan.stats,
      by_category: byCategory,
      sample: plan.relations.slice(0, 40).map(sampleRow),
    };

    if (run.dry_run) {
      await updateRun(admin, run.id, { status: "done", processed: plan.stats.rows_with_related, relations_created: 0, summary, finished_at: new Date().toISOString() });
      return;
    }

    let created = 0;
    for (let i = 0; i < plan.relations.length; i += 500) {
      const chunk = plan.relations.slice(i, i + 500).map((r) => toInsert(r, run, SUPPLIER_SOURCE, { source_feed_id: feed.id }));
      const { data, error } = await admin
        .from("product_relations")
        .upsert(chunk, { onConflict: "source_product_id,target_product_id,relation_type", ignoreDuplicates: true })
        .select("id");
      if (error) throw new Error(error.message);
      created += data?.length ?? 0;
      await updateRun(admin, run.id, { relations_created: created, processed: Math.min(plan.stats.rows_with_related, Math.round(((i + 500) / Math.max(1, plan.relations.length)) * plan.stats.rows_with_related)) });
    }

    // Só pendentes do fornecedor que deixaram de estar no feed (nunca manuais, aprovadas ou rejeitadas).
    let removed = 0;
    for (const s of plan.stale) {
      const { data } = await admin
        .from("product_relations")
        .delete()
        .eq("workspace_id", run.workspace_id)
        .eq("source", SUPPLIER_SOURCE)
        .eq("validation_status", "pending")
        .eq("source_product_id", s.source_product_id)
        .eq("target_product_id", s.target_product_id)
        .select("id");
      removed += data?.length ?? 0;
    }

    const hashRows = [...plan.hashes].map(([sku_key, related_hash]) => ({ feed_id: feed.id, workspace_id: run.workspace_id, sku_key, related_hash, synced_at: new Date().toISOString() }));
    for (let i = 0; i < hashRows.length; i += 1000) {
      const { error } = await admin.from("product_relation_feed_state").upsert(hashRows.slice(i, i + 1000), { onConflict: "feed_id,sku_key" });
      if (error) throw new Error(error.message);
    }

    await updateRun(admin, run.id, {
      status: "done",
      processed: plan.stats.rows_with_related,
      relations_created: created,
      summary: { ...summary, removed_stale: removed, skipped_on_insert: plan.relations.length - created },
      finished_at: new Date().toISOString(),
    });
  } catch (e) {
    await updateRun(admin, run.id, { status: "failed", error: e instanceof Error ? e.message.slice(0, 500) : "Erro", finished_at: new Date().toISOString() });
  }
}

function toInsert(r: PlannedRelation, run: Run, source: string, extra: Record<string, unknown> = {}) {
  return {
    workspace_id: run.workspace_id,
    source_product_id: r.source_product_id,
    target_product_id: r.target_product_id,
    relation_type: r.relation_type,
    commercial_intent: r.commercial_intent,
    reason: r.reason,
    relation_reason: r.reason,
    evidence: r.evidence,
    confidence: r.confidence,
    source,
    validation_status: "pending",
    is_active: false,
    created_by: run.created_by,
    run_id: run.id,
    ...extra,
  };
}

function sampleRow(r: PlannedRelation) {
  return { source_sku: r.source_sku, target_sku: r.target_sku, relation_type: r.relation_type, evidence: r.evidence };
}

function categoryBreakdown(relations: PlannedRelation[], products: { id: string; store_category_id: string | null }[]) {
  const cat = new Map(products.map((p) => [p.id, p.store_category_id ?? "none"]));
  const out: Record<string, { products: number; relations: number }> = {};
  const seen = new Set<string>();
  for (const r of relations) {
    const c = cat.get(r.source_product_id) ?? "none";
    out[c] ??= { products: 0, relations: 0 };
    out[c].relations++;
    if (!seen.has(r.source_product_id)) { seen.add(r.source_product_id); out[c].products++; }
  }
  return out;
}

// ── Fonte 2: IA ──────────────────────────────────────────────────────────────

const AI_SPEC: LLMTaskSpec<AIPromptInput> = {
  id: "product-relations-bulk",
  version: AI_PROMPT_VERSION,
  system: AI_SYSTEM_PROMPT,
  buildUserMessage: buildAIUserMessage,
  tool: AI_TOOL,
  models: ["google/gemini-3-flash-preview", "google/gemini-2.5-flash"],
  tier: "light",
  maxTokens: 1500,
  temperature: 0.2,
  timeoutMs: 45_000,
};

interface CatalogCache {
  products: AICatalogProduct[];
}

async function loadAICatalog(admin: Admin, workspaceId: string): Promise<CatalogCache> {
  const [rows, cats] = await Promise.all([
    readAll<{ id: string; sku: string | null; name: string | null; brand: string | null; store_category_id: string | null; base_price: number | null; status: string | null; stock_status: string | null }>((a, b) =>
      admin.from("products").select("id, sku, name, brand, store_category_id, base_price, status, stock_status").eq("workspace_id", workspaceId).order("id").range(a, b)),
    readAll<{ id: string; name: string; parent_id: string | null }>((a, b) =>
      admin.from("product_categories").select("id, name, parent_id").eq("workspace_id", workspaceId).order("id").range(a, b)),
  ]);
  const byId = new Map(cats.map((c) => [c.id, c]));
  const root = (id: string | null) => {
    let c = id ? byId.get(id) : undefined;
    for (let i = 0; c?.parent_id && i < 6; i++) c = byId.get(c.parent_id) ?? c;
    return c?.id ?? null;
  };
  return {
    products: rows.map((p) => ({
      id: p.id, sku: p.sku, name: p.name, brand: p.brand,
      categoryId: p.store_category_id, rootCategoryId: root(p.store_category_id),
      categoryName: p.store_category_id ? byId.get(p.store_category_id)?.name ?? null : null,
      price: p.base_price, status: p.status, stockStatus: p.stock_status,
    })),
  };
}

function docText(p: { short_description?: string | null; commercial_description?: string | null; specifications?: unknown }): string {
  const specs = p.specifications && typeof p.specifications === "object"
    ? Object.entries(p.specifications as Record<string, unknown>).map(([k, v]) => `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`).join(" · ")
    : "";
  return [stripHtml(p.short_description), stripHtml(p.commercial_description), stripHtml(specs)].filter(Boolean).join(" · ").slice(0, 20_000);
}

type AIOutcome = { status: "done" | "failed" | "retry"; created: number; rejected: number; credits: number; error?: string; stopRun?: string };

async function processAIProduct(admin: Admin, run: Run, cache: CatalogCache, productId: string): Promise<AIOutcome> {
  const source = cache.products.find((p) => p.id === productId);
  if (!source) return { status: "failed", created: 0, rejected: 0, credits: 0, error: "Produto não encontrado" };

  const [{ data: full }, rels, cooc] = await Promise.all([
    admin.from("products").select("short_description, commercial_description, specifications").eq("id", productId).eq("workspace_id", run.workspace_id).maybeSingle(),
    admin.from("product_relations").select("source_product_id, target_product_id, source")
      .eq("workspace_id", run.workspace_id).or(`source_product_id.eq.${productId},target_product_id.eq.${productId}`).limit(1000),
    admin.from("product_cooccurrence").select("product_b, cooccurrence_count").eq("workspace_id", run.workspace_id).eq("product_a", productId).limit(50)
      .then((r) => r, () => ({ data: null })),
  ]);
  const sourceDoc = docText(full ?? {});
  const existingPairs = new Set<string>();
  const supplierLinks = new Set<string>();
  for (const r of (rels.data ?? []) as { source_product_id: string; target_product_id: string; source: string | null }[]) {
    if (r.source_product_id === productId) existingPairs.add(pairKey(r.source_product_id, r.target_product_id));
    if (r.source === SUPPLIER_SOURCE) supplierLinks.add(r.source_product_id === productId ? r.target_product_id : r.source_product_id);
  }
  const cooccurrence = new Map<string, number>(((cooc as { data: { product_b: string; cooccurrence_count: number }[] | null }).data ?? []).map((c) => [c.product_b, c.cooccurrence_count || 0]));

  const candidates = rankCandidates(source, cache.products, { supplierLinks, cooccurrence, sourceDocText: sourceDoc })
    .filter((c) => !existingPairs.has(pairKey(productId, c.product.id)));
  // Sem candidatos com evidência não há chamada à IA (nem crédito gasto).
  if (!candidates.length) return { status: "done", created: 0, rejected: 0, credits: 0 };

  const { data: targetDocsRows } = await admin.from("products").select("id, short_description, commercial_description, specifications")
    .eq("workspace_id", run.workspace_id).in("id", candidates.map((c) => c.product.id));
  const targetDocText = new Map(((targetDocsRows ?? []) as { id: string; short_description: string | null; commercial_description: string | null; specifications: unknown }[]).map((r) => [r.id, docText(r)]));

  let suggestions: AISuggestionRaw[];
  try {
    const res = await runLLMTask(
      AI_SPEC,
      buildAIPromptInput(source, sourceDoc, candidates, cooccurrence.size > 0),
      parseAIOutput,
      { workspaceId: run.workspace_id, userId: run.created_by, entityType: "product", entityId: productId },
      { db: admin as never, fetch: (u, init) => fetch(u, init), env: (k) => Deno.env.get(k) },
    );
    suggestions = res.output;
  } catch (e) {
    if (e instanceof AIQuotaDeniedError) return { status: "retry", created: 0, rejected: 0, credits: 0, stopRun: "Créditos de IA do workspace esgotados. A execução parou; os produtos que faltam ficam na fila." };
    if (e instanceof LLMProviderError && e.status === 429) return { status: "retry", created: 0, rejected: 0, credits: 0, error: "Limite de pedidos da IA" };
    if (e instanceof LLMRefusalError || e instanceof LLMValidationError) return { status: "failed", created: 0, rejected: 0, credits: 0, error: "Resposta da IA inválida" };
    return { status: "failed", created: 0, rejected: 0, credits: 0, error: e instanceof Error ? e.message : "Erro da IA" };
  }

  const { accepted, rejected } = validateAISuggestions({ source, candidates, suggestions, existingPairs, targetDocText, max: AI_MAX_SUGGESTIONS });
  let created = 0;
  if (accepted.length) {
    const rows = accepted.map((r) => ({ ...toInsert(r, run, AI_BULK_SOURCE), evidence: [...r.evidence, `Pontuação do candidato: ${r.rank_score}`] }));
    const { data, error } = await admin.from("product_relations")
      .upsert(rows, { onConflict: "source_product_id,target_product_id,relation_type", ignoreDuplicates: true }).select("id");
    if (error) return { status: "failed", created: 0, rejected: rejected.length, credits: 1, error: error.message };
    created = data?.length ?? 0;
  }
  return { status: "done", created, rejected: rejected.length, credits: 1 };
}

async function tickAIRun(admin: Admin, run: Run, deadline: number) {
  const cache = await loadAICatalog(admin, run.workspace_id);
  while (Date.now() < deadline) {
    const { data: claims, error } = await admin.rpc("product_relation_ai_claim", { p_run: run.id, p_limit: AI_CONCURRENCY });
    if (error) throw new Error(error.message);
    const list = (claims ?? []) as { product_id: string; claim_token: string }[];
    if (!list.length) {
      // Nada por reservar: fecha a execução se já não houver produtos em aberto.
      const { count } = await admin.from("product_relation_run_items").select("product_id", { count: "exact", head: true }).eq("run_id", run.id).in("status", ["pending", "claimed"]);
      if (!count) await admin.from("product_relation_runs").update({ status: "done", finished_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", run.id).eq("status", "running");
      return;
    }
    let stop: string | null = null;
    await Promise.all(list.map(async (c) => {
      let outcome: AIOutcome;
      try {
        outcome = await processAIProduct(admin, run, cache, c.product_id);
      } catch (e) {
        outcome = { status: "failed", created: 0, rejected: 0, credits: 0, error: e instanceof Error ? e.message : "Erro" };
      }
      if (outcome.stopRun) stop = outcome.stopRun;
      await admin.rpc("product_relation_ai_finish", {
        p_run: run.id, p_product: c.product_id, p_token: c.claim_token, p_status: outcome.status,
        p_created: outcome.created, p_rejected: outcome.rejected, p_error: outcome.error ?? null, p_credits: outcome.credits,
      });
    }));
    if (stop) {
      await updateRun(admin, run.id, { status: "failed", error: stop, finished_at: new Date().toISOString() });
      return;
    }
    const { data: still } = await admin.from("product_relation_runs").select("status").eq("id", run.id).maybeSingle();
    if (still?.status !== "running") return; // cancelada entretanto
  }
}

async function tick(admin: Admin) {
  const deadline = Date.now() + TICK_BUDGET_MS;
  const { data: runs } = await admin.from("product_relation_runs").select("*").eq("kind", "ai").eq("status", "running").eq("dry_run", false).order("created_at").limit(3);
  for (const run of (runs ?? []) as Run[]) {
    if (Date.now() >= deadline) break;
    try {
      await tickAIRun(admin, run, deadline);
    } catch (e) {
      console.error(`[product-relations-bulk] execução ${run.id}:`, e instanceof Error ? e.message : e);
    }
  }
}

/** Simulação da IA: âmbito, produtos já analisados, candidatos numa amostra e créditos. */
async function simulateAI(admin: Admin, run: Run) {
  try {
    const cache = await loadAICatalog(admin, run.workspace_id);
    const scope = await scopeProductIds(admin, run);
    const inScope = cache.products.filter((p) => (!scope || scope.has(p.id)) && ["active", "draft"].includes(p.status || "active"));

    const done = new Set<string>();
    if (!run.scope?.reanalyse) {
      const rows = await readAll<{ product_id: string }>((a, b) =>
        admin.from("product_relation_run_items").select("product_id").eq("workspace_id", run.workspace_id).eq("status", "done").order("product_id").range(a, b));
      rows.forEach((r) => done.add(r.product_id));
    }
    const toAnalyse = inScope.filter((p) => !done.has(p.id));

    const supplierRels = await readAll<{ source_product_id: string; target_product_id: string }>((a, b) =>
      admin.from("product_relations").select("source_product_id, target_product_id").eq("workspace_id", run.workspace_id).eq("source", SUPPLIER_SOURCE).order("id").range(a, b));
    const links = new Map<string, Set<string>>();
    const add = (a: string, b: string) => { const s = links.get(a) ?? new Set<string>(); s.add(b); links.set(a, s); };
    supplierRels.forEach((r) => { add(r.source_product_id, r.target_product_id); add(r.target_product_id, r.source_product_id); });

    const { count: salesPairs } = await admin.from("product_cooccurrence").select("product_a", { count: "exact", head: true }).eq("workspace_id", run.workspace_id)
      .then((r) => r, () => ({ count: 0 }));

    const sampleSize = Math.min(200, toAnalyse.length);
    const step = toAnalyse.length / Math.max(1, sampleSize);
    let withCandidates = 0, candidatesTotal = 0, strong = 0;
    for (let i = 0; i < sampleSize; i++) {
      const p = toAnalyse[Math.floor(i * step)];
      const c = rankCandidates(p, cache.products, { supplierLinks: links.get(p.id) });
      if (c.length) withCandidates++;
      candidatesTotal += c.length;
      strong += c.filter((x) => x.signals.some((s) => ["supplier", "documented", "sales", "family"].includes(s.kind))).length;
    }

    const { data: plan } = await admin.from("workspace_plans").select("plan, calls_included, calls_used").eq("workspace_id", run.workspace_id).eq("status", "active").maybeSingle();
    const remaining = plan ? Math.max(0, Number(plan.calls_included) - Number(plan.calls_used)) : null;
    const factor = sampleSize ? toAnalyse.length / sampleSize : 0;
    const summary = {
      products_in_scope: inScope.length,
      products_already_analysed: inScope.length - toAnalyse.length,
      products_to_analyse: toAnalyse.length,
      sample_size: sampleSize,
      products_with_candidates_estimate: Math.round(withCandidates * factor),
      avg_candidates_per_product: sampleSize ? +(candidatesTotal / sampleSize).toFixed(1) : 0,
      avg_strong_candidates_per_product: sampleSize ? +(strong / sampleSize).toFixed(1) : 0,
      max_suggestions: Math.round(withCandidates * factor) * AI_MAX_SUGGESTIONS,
      sales_pairs: salesPairs ?? 0,
      credits_needed_max: Math.round(withCandidates * factor),
      credits_remaining: remaining,
      catalogue_size: cache.products.length,
    };
    await updateRun(admin, run.id, { status: "done", total: toAnalyse.length, credits_estimated: summary.credits_needed_max, summary, finished_at: new Date().toISOString() });
  } catch (e) {
    await updateRun(admin, run.id, { status: "failed", error: e instanceof Error ? e.message.slice(0, 500) : "Erro", finished_at: new Date().toISOString() });
  }
}

// ── HTTP ─────────────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "method_not_allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ success: false, error: "Pedido inválido" }, 400);
  }

  const cronSecret = req.headers.get("x-cron-secret") ?? "";
  const bearer = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const byServiceKey = body?.action === "tick" && !!serviceKey && bearer === serviceKey;
  if (body?.action === "tick" && (cronSecret || byServiceKey)) {
    if (!byServiceKey) {
      const { data: cfg } = await admin.from("_cron_config").select("value").eq("key", SECRET_KEY).maybeSingle();
      if (!cfg?.value || cfg.value !== cronSecret) return json({ success: false, error: "forbidden" }, 403);
    }
    background(tick(admin));
    return json({ success: true, started: true });
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return json({ success: false, error: "Unauthorized" }, 401);
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
  const { data: claims } = await asUser.auth.getClaims(authHeader.slice(7));
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) return json({ success: false, error: "Unauthorized" }, 401);

  if (body.action === "cancel") {
    if (!UUID.test(String(body.run_id))) return json({ success: false, error: "run_id em falta" }, 400);
    const { data: run } = await admin.from("product_relation_runs").select("id, workspace_id, status").eq("id", body.run_id).maybeSingle();
    if (!run) return json({ success: false, error: "Execução não encontrada" }, 404);
    const { error: denied } = await asUser.rpc("sir_assert_manager", { _workspace_id: run.workspace_id });
    if (denied) return json({ success: false, error: "Sem permissão para gerir o catálogo deste workspace" }, 403);
    await admin.from("product_relation_runs").update({ status: "cancelled", finished_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", run.id).in("status", ["queued", "running"]);
    return json({ success: true });
  }

  if (body.action !== "start") return json({ success: false, error: "Ação inválida" }, 400);
  const workspaceId = String(body.workspace_id ?? "");
  const kind = body.kind === "ai" ? "ai" : body.kind === "supplier_feed" ? "supplier_feed" : null;
  if (!UUID.test(workspaceId) || !kind) return json({ success: false, error: "workspace_id e kind são obrigatórios" }, 400);
  const { error: denied } = await asUser.rpc("sir_assert_manager", { _workspace_id: workspaceId });
  if (denied) return json({ success: false, error: "Sem permissão para gerir o catálogo deste workspace" }, 403);

  const categoryIds = Array.isArray(body.scope?.category_ids) ? body.scope.category_ids.filter((x: unknown) => UUID.test(String(x))).slice(0, 200) : [];
  const scope = { category_ids: categoryIds, published_only: body.scope?.published_only === true, reanalyse: body.scope?.reanalyse === true };
  const dryRun = body.dry_run === true;

  let feedId: string | null = null;
  if (kind === "supplier_feed") {
    feedId = String(body.feed_id ?? "");
    if (!UUID.test(feedId)) return json({ success: false, error: "Escolha o feed do fornecedor" }, 400);
    const { data: feed } = await admin.from("supplier_feeds").select("id").eq("id", feedId).eq("workspace_id", workspaceId).maybeSingle();
    if (!feed) return json({ success: false, error: "Feed não encontrado neste workspace" }, 404);
  }

  const { data: run, error } = await admin.from("product_relation_runs").insert({
    workspace_id: workspaceId, kind, dry_run: dryRun, status: dryRun ? "running" : kind === "ai" ? "queued" : "running",
    scope, feed_id: feedId, incremental: body.incremental !== false, created_by: userId, started_at: new Date().toISOString(),
  }).select("*").single();
  if (error) {
    if (error.code === "23505") return json({ success: false, error: "Já há uma execução desta fonte em curso neste workspace." }, 409);
    return json({ success: false, error: error.message }, 500);
  }

  if (kind === "supplier_feed") {
    background(runSupplier(admin, run as Run));
  } else if (dryRun) {
    background(simulateAI(admin, run as Run));
  } else {
    const { error: qErr } = await admin.rpc("product_relation_ai_enqueue", { p_run: run.id });
    if (qErr) {
      await updateRun(admin, run.id, { status: "failed", error: qErr.message });
      return json({ success: false, error: qErr.message }, 500);
    }
    background(tick(admin));
  }
  return json({ success: true, run_id: run.id, dry_run: dryRun });
});
