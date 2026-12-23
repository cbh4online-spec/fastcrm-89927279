import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { auditCall, isWorkspaceMember } from "../safeRead";
import { nextTaskOffset, taskDueFilter, taskDueState } from "../taskSequenceHelpers";
export { lisbonDayBounds, taskDueState, nextTaskOffset } from "../taskSequenceHelpers";

const lisbonDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(d);

export function daysUntilLisbon(dueAt: string, now = new Date()): number {
  const a = Date.parse(lisbonDay(new Date(dueAt)));
  const b = Date.parse(lisbonDay(now));
  return Math.round((a - b) / 86_400_000);
}

export default defineTool({
  name: "list_my_open_tasks",
  title: "As minhas tarefas abertas",
  description: "Lista as tarefas abertas atribuídas ao utilizador autenticado, sem dados de contacto. Para ler todas, repetir com offset = next_offset até next_offset ser null. Permite filtrar por sequência e prazo (overdue: atrasadas; today: hoje, ainda não atrasadas).",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    limit: z.number().int().min(1).max(200).default(20).describe("Resultados por página (máximo 200)."),
    offset: z.number().int().min(0).max(100000).default(0).describe("Quantas tarefas saltar (paginação)."),
    sequence_id: z.string().uuid().optional().describe("Filtrar por esta sequência de tarefas."),
    due: z.enum(["overdue", "today"]).optional().describe("Prazo: atrasadas ou hoje ainda não atrasadas, em Lisboa."),
  },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id, limit = 20, offset = 0, sequence_id, due }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const t0 = Date.now();
    const userId = ctx.getUserId();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
    if (!(await isWorkspaceMember(supabase, workspace_id, userId!))) return errorResult("Sem acesso a este workspace.");
    auditWorkspace = workspace_id;
    const now = new Date();
    let query = supabase
      .from("tasks")
      .select("id, title, due_at, priority, status, related_type, related_id, sequence_id, sequence_step_id", { count: "exact" })
      .eq("workspace_id", workspace_id)
      .eq("assigned_to", userId)
      .not("status", "in", "(done,completed,cancelled)")
      .order("due_at", { ascending: true, nullsFirst: false })
      .order("id", { ascending: true })
      .range(offset, offset + limit - 1);
    if (sequence_id) query = query.eq("sequence_id", sequence_id);
    if (due) query = query.or(taskDueFilter(due, now));
    const { data, error, count } = await query;
    if (error) return errorResult("Não foi possível ler as tarefas.");
    const stepIds = [...new Set((data ?? []).map((task) => task.sequence_step_id).filter((id): id is string => typeof id === "string"))];
    const steps = stepIds.length ? await supabase.from("task_sequence_steps").select("id,position").eq("workspace_id", workspace_id).in("id", stepIds) : { data: [], error: null };
    if (steps.error) return errorResult("Não foi possível ler os passos das tarefas.");
    const positions = new Map((steps.data ?? []).map((step) => [step.id, step.position]));
    const tasks = (data ?? []).map((t) => ({
      id: t.id, title: t.title, status: t.status, priority: t.priority ?? null,
      entity_type: t.related_type ?? null,
      due_at: t.due_at ?? null,
      days_until_due: t.due_at ? daysUntilLisbon(t.due_at, now) : null,
      related_id: t.related_id ?? null, sequence_id: t.sequence_id ?? null,
      sequence_step_position: positions.get(t.sequence_step_id) ?? null,
      due_state: taskDueState(t.due_at ?? null, now),
    }));
    ok = true;
    const total = count ?? tasks.length;
    return jsonResult({ total, offset, count: tasks.length, next_offset: nextTaskOffset(total, offset, tasks.length), tasks });
    } catch { return errorResult("Não foi possível ler as tarefas."); }
    finally { await auditCall(supabase, ctx, "list_my_open_tasks", auditWorkspace, t0, ok); }
  },
});
