/** Relações de produtos em massa — chamadas à função product-relations-bulk e às RPCs de revisão. */

import { supabase } from "@/integrations/supabase/client";

// As tabelas e RPCs desta funcionalidade ainda não estão nos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export type RelationRunKind = "supplier_feed" | "ai";

export interface RelationRunScope {
  category_ids?: string[] | undefined;
  published_only?: boolean | undefined;
  reanalyse?: boolean | undefined;
}

export interface RelationRun {
  id: string;
  workspace_id: string;
  kind: RelationRunKind;
  dry_run: boolean;
  status: "queued" | "running" | "done" | "failed" | "cancelled";
  scope: RelationRunScope;
  feed_id: string | null;
  incremental: boolean;
  total: number;
  processed: number;
  failed: number;
  relations_created: number;
  credits_estimated: number;
  credits_used: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  summary: Record<string, any>;
  error: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface ReviewFilters {
  source?: string | undefined;
  relation_type?: string | undefined;
  validation_status?: string | undefined;
  category_ids?: string[] | undefined;
  run_id?: string | undefined;
}

export interface ReviewRow {
  id: string;
  relation_type: string;
  source: string | null;
  validation_status: string | null;
  confidence: string | null;
  reason: string | null;
  evidence: unknown;
  created_at: string;
  source_product: { id: string; name: string | null; sku: string | null } | null;
  target_product: { id: string; name: string | null; sku: string | null } | null;
}

export const isActiveRun = (r: Pick<RelationRun, "status">) => r.status === "queued" || r.status === "running";

/** Percentagem de progresso de uma execução (0–100). */
export function runProgress(r: Pick<RelationRun, "total" | "processed" | "status">): number {
  if (r.status === "done") return 100;
  if (!r.total) return 0;
  return Math.min(100, Math.round((r.processed / r.total) * 100));
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("product-relations-bulk", { body });
  if (error) {
    // Mensagem do servidor quando existe (409 execução em curso, 403 sem permissão…).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ctx = (error as any)?.context;
    let message = error.message;
    try {
      const parsed = ctx && typeof ctx.json === "function" ? await ctx.json() : null;
      if (parsed?.error) message = parsed.error;
    } catch { /* corpo não JSON */ }
    throw new Error(message);
  }
  if (data && data.success === false) throw new Error(data.error || "Não foi possível iniciar");
  return data as T;
}

export function startRelationRun(input: {
  workspaceId: string;
  kind: RelationRunKind;
  dryRun: boolean;
  feedId?: string | null | undefined;
  incremental?: boolean | undefined;
  scope: RelationRunScope;
}): Promise<{ run_id: string }> {
  return invoke({
    action: "start",
    workspace_id: input.workspaceId,
    kind: input.kind,
    dry_run: input.dryRun,
    feed_id: input.feedId ?? null,
    incremental: input.incremental !== false,
    scope: input.scope,
  });
}

export function cancelRelationRun(runId: string): Promise<unknown> {
  return invoke({ action: "cancel", run_id: runId });
}

export async function listRelationRuns(workspaceId: string, limit = 30): Promise<RelationRun[]> {
  const { data, error } = await db
    .from("product_relation_runs")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as RelationRun[];
}

export interface RelationCount {
  source: string;
  relation_type: string;
  validation_status: string;
  count: number;
}

export async function fetchRelationCounts(workspaceId: string): Promise<RelationCount[]> {
  const { data, error } = await db.rpc("product_relations_bulk_counts", { p_workspace: workspaceId });
  if (error) throw error;
  return (data ?? []) as RelationCount[];
}

export async function fetchReviewPage(workspaceId: string, filters: ReviewFilters, page: number, pageSize = 50, categoryTree?: string[] | null) {
  const inner = categoryTree && categoryTree.length ? "!inner" : "";
  let q = db
    .from("product_relations")
    .select(
      `id, relation_type, source, validation_status, confidence, reason, evidence, created_at,
       source_product:products!product_relations_source_product_id_fkey${inner}(id, name, sku, store_category_id),
       target_product:products!product_relations_target_product_id_fkey(id, name, sku)`,
      { count: "exact" },
    )
    .eq("workspace_id", workspaceId);
  if (filters.validation_status) q = q.eq("validation_status", filters.validation_status);
  if (filters.source) q = q.eq("source", filters.source);
  if (filters.relation_type) q = q.eq("relation_type", filters.relation_type);
  if (filters.run_id) q = q.eq("run_id", filters.run_id);
  if (categoryTree && categoryTree.length) q = q.in("source_product.store_category_id", categoryTree);
  const from = page * pageSize;
  const { data, error, count } = await q.order("created_at", { ascending: false }).order("id").range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: (data ?? []) as ReviewRow[], total: (count ?? 0) as number };
}

/**
 * Filtro enviado à revisão em massa. Leva sempre o estado «pendente»: o servidor só toca em
 * pendentes e recusa um filtro vazio, por isso «todas as pendentes» tem de ir declarado.
 */
export function reviewFilterPayload(filters: ReviewFilters | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = { validation_status: "pending" };
  if (filters?.source) out["source"] = filters.source;
  if (filters?.relation_type) out["relation_type"] = filters.relation_type;
  if (filters?.run_id) out["run_id"] = filters.run_id;
  if (filters?.category_ids?.length) out["category_ids"] = filters.category_ids;
  return out;
}

/** Aprova ou rejeita relações pendentes por ids ou por filtro (só gestores; nunca toca nas já validadas). */
export async function reviewRelations(workspaceId: string, action: "approve" | "reject", target: { ids?: string[] | undefined; filters?: ReviewFilters | undefined }): Promise<number> {
  const { data, error } = await db.rpc("product_relations_review", {
    p_workspace: workspaceId,
    p_action: action,
    p_ids: target.ids ?? null,
    p_filters: target.ids ? {} : reviewFilterPayload(target.filters),
  });
  if (error) throw error;
  return Number(data ?? 0);
}

/** Ids da categoria e de todas as descendentes (para filtrar pela árvore da loja). */
export function categoryDescendants(categories: { id: string; parent_id?: string | null | undefined }[], ids: string[]): string[] {
  const children = new Map<string, string[]>();
  for (const c of categories) {
    if (!c.parent_id) continue;
    const list = children.get(c.parent_id) ?? [];
    list.push(c.id);
    children.set(c.parent_id, list);
  }
  const out = new Set<string>();
  const stack = [...ids];
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    stack.push(...(children.get(id) ?? []));
  }
  return [...out];
}

/** Texto da evidência guardada (lista de frases ou objeto antigo). */
export function evidenceLines(evidence: unknown): string[] {
  if (Array.isArray(evidence)) return evidence.map((e) => String(e)).filter(Boolean);
  if (evidence && typeof evidence === "object") return Object.values(evidence as Record<string, unknown>).map((v) => String(v));
  return [];
}
