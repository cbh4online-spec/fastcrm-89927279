// Leitura de dados do CRM para a app móvel. Usa sempre o cliente do próprio utilizador (RLS aplica-se).
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { sortTasksWithinDay, taskDueBucket, taskDueTimeLabel } from "@/lib/tasks/taskDue";

const TASK_COLUMNS = "id, title, due_at, priority, status, related_type";
const LEAD_COLUMNS = "id, name, company_name, phone, email, status, source, awaiting_open, created_at";

type TaskRow = {
  id: string;
  title: string;
  due_at: string | null;
  priority: string | null;
  status: string;
  related_type: string | null;
};

type LeadRow = {
  id: string;
  name: string | null;
  company_name: string | null;
  phone: string | null;
  email: string | null;
  status: string | null;
  source: string | null;
  awaiting_open: boolean | null;
  created_at: string;
};

function toIso(value: string): string {
  return new Date(value).toISOString();
}

export function toMobileTask(row: TaskRow, now: Date) {
  return {
    id: row.id,
    title: row.title,
    dueAt: row.due_at ? toIso(row.due_at) : null,
    due: taskDueBucket({ due_at: row.due_at, status: row.status }, now),
    timeLabel: taskDueTimeLabel(row.due_at),
    priority: row.priority,
    relatedType: row.related_type,
  };
}

export function toMobileLead(row: LeadRow) {
  return {
    id: row.id,
    name: row.name?.trim() || row.company_name?.trim() || "Sem nome",
    companyName: row.company_name,
    phone: row.phone,
    email: row.email,
    status: row.status,
    source: row.source,
    isNew: row.awaiting_open === true,
    createdAt: toIso(row.created_at),
  };
}

/** Tarefas pendentes atribuídas ao utilizador, ordenadas por prazo (sem data no fim). */
export async function fetchMyPendingTasks(supabase: SupabaseClient<Database>, workspaceId: string, userId: string) {
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_COLUMNS)
    .eq("workspace_id", workspaceId)
    .eq("assigned_to", userId)
    .eq("status", "pending")
    .order("due_at", { ascending: true, nullsFirst: false })
    .order("id", { ascending: true })
    .limit(300);
  if (error) throw error;
  const now = new Date();
  return (data as TaskRow[]).map((row) => toMobileTask(row, now));
}

/** «Por tratar»: atrasadas primeiro, depois as de hoje (dia inteiro antes das que têm hora). */
export function pickDueNow<T extends { due: string; dueAt: string | null }>(tasks: T[]): T[] {
  const overdue = tasks.filter((task) => task.due === "overdue");
  const today = sortTasksWithinDay(
    tasks.filter((task) => task.due === "today").map((task) => ({ ...task, due_at: task.dueAt })),
  ).map(({ due_at: _dueAt, ...task }) => task as unknown as T);
  return [...overdue, ...today];
}

export async function fetchNewLeads(supabase: SupabaseClient<Database>, workspaceId: string) {
  const [{ data: count, error: countError }, { data, error }] = await Promise.all([
    supabase.rpc("unseen_inbound_leads_count", { p_workspace_id: workspaceId }),
    supabase
      .from("leads")
      .select(LEAD_COLUMNS)
      .eq("workspace_id", workspaceId)
      .eq("awaiting_open", true)
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .limit(5),
  ]);
  if (countError) throw countError;
  if (error) throw error;
  return { count: Number(count ?? 0), leads: (data as LeadRow[]).map(toMobileLead) };
}

export const LEADS_PAGE_SIZE = 30;

export async function fetchLeadsPage(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  search: string,
  offset: number,
) {
  let query = supabase
    .from("leads")
    .select(LEAD_COLUMNS)
    .eq("workspace_id", workspaceId)
    .is("archived_at", null);
  // Vírgulas e parênteses partiriam o filtro «or»; a pesquisa aceita só o texto simples.
  const term = search.replace(/[,()%*\\]/g, " ").trim();
  if (term) {
    const like = `%${term}%`;
    query = query.or(`name.ilike.${like},company_name.ilike.${like},email.ilike.${like},phone.ilike.${like}`);
  }
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: true })
    .range(offset, offset + LEADS_PAGE_SIZE);
  if (error) throw error;
  const rows = data as LeadRow[];
  const page = rows.slice(0, LEADS_PAGE_SIZE);
  return {
    leads: page.map(toMobileLead),
    nextOffset: rows.length > LEADS_PAGE_SIZE ? offset + page.length : null,
  };
}
