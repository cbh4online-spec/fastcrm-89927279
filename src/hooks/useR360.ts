import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaceModules } from "@/hooks/useWorkspaceModules";
import { useCreateTask } from "@/hooks/useTasks";
import { toast } from "sonner";
import {
  R360_MODULE_SLUG,
  type R360Alert,
  type R360EntityType,
  type R360NextAction,
  type R360Score,
  type R360Snapshot,
  type R360State,
} from "@/lib/r360/model";

// As tabelas r360_* ainda não estão nos tipos gerados; o acesso fica concentrado aqui.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export function useR360Enabled(): boolean {
  const { installedModuleIds } = useWorkspaceModules();
  return installedModuleIds.includes(R360_MODULE_SLUG);
}

export function useR360Score(type: R360EntityType, id: string | undefined) {
  const enabled = useR360Enabled();
  return useQuery<R360Score | null>({
    queryKey: ["r360", "score", type, id],
    enabled: enabled && !!id,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await db.from("r360_scores").select("*").eq("entity_type", type).eq("entity_id", id).maybeSingle();
      if (error) throw error;
      return (data as R360Score) ?? null;
    },
  });
}

export function useR360History(type: R360EntityType, id: string | undefined) {
  const enabled = useR360Enabled();
  return useQuery<R360Snapshot[]>({
    queryKey: ["r360", "history", type, id],
    enabled: enabled && !!id,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const since = new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10);
      const { data, error } = await db.from("r360_snapshots").select("day, score, state")
        .eq("entity_type", type).eq("entity_id", id).gte("day", since).order("day", { ascending: true });
      if (error) throw error;
      return (data as R360Snapshot[]) ?? [];
    },
  });
}

/** Regista quem abriu a ficha 360º (uma vez por montagem). Falhas não interrompem a ficha. */
export function useR360LogView(type: R360EntityType, id: string | undefined, active: boolean) {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  useEffect(() => {
    if (!active || !id || !currentWorkspace?.id || !user?.id) return;
    void db.from("r360_access_log").insert({ workspace_id: currentWorkspace.id, user_id: user.id, entity_type: type, entity_id: id })
      .then(() => undefined, () => undefined);
  }, [active, id, type, currentWorkspace?.id, user?.id]);
}

export function useR360Refresh() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ type, id }: { type: R360EntityType; id: string }) => {
      const { error } = await db.rpc("r360_refresh", { p_type: type, p_id: id });
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["r360", "score", v.type, v.id] });
      qc.invalidateQueries({ queryKey: ["r360", "history", v.type, v.id] });
      qc.invalidateQueries({ queryKey: ["r360", "alerts"] });
    },
    onError: (e: Error) => toast.error("Não foi possível atualizar a nota", { description: e.message }),
  });
}

export function useR360Alerts(opts?: { type?: R360EntityType | undefined; id?: string | undefined }) {
  const enabled = useR360Enabled();
  const { currentWorkspace } = useWorkspace();
  return useQuery<R360Alert[]>({
    queryKey: ["r360", "alerts", currentWorkspace?.id, opts?.type ?? null, opts?.id ?? null],
    enabled: enabled && !!currentWorkspace?.id,
    staleTime: 30_000,
    queryFn: async () => {
      let q = db.from("r360_alerts").select("*").eq("workspace_id", currentWorkspace!.id)
        .in("status", ["aberto", "adiado"]).order("created_at", { ascending: false }).limit(100);
      if (opts?.type) q = q.eq("entity_type", opts.type);
      if (opts?.id) q = q.eq("entity_id", opts.id);
      const { data, error } = await q;
      if (error) throw error;
      return (data as R360Alert[]) ?? [];
    },
  });
}

export function useR360AlertAction() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "tratado" | "adiar7" }) => {
      const patch = action === "tratado"
        ? { status: "tratado", handled_at: new Date().toISOString(), handled_by: user?.id ?? null }
        : { status: "adiado", snoozed_until: new Date(Date.now() + 7 * 86_400_000).toISOString() };
      const { error } = await db.from("r360_alerts").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["r360", "alerts"] });
      toast.success(v.action === "tratado" ? "Alerta marcado como tratado" : "Alerta adiado 7 dias");
    },
    onError: (e: Error) => toast.error("Não foi possível atualizar o alerta", { description: e.message }),
  });
}

export interface R360BoardRow extends R360Score {
  name: string;
  assigned_to: string | null;
}

export interface R360BoardData {
  rows: R360BoardRow[];
  counts: Record<R360State, number>;
}

const BOARD_COLUMNS = "entity_type, entity_id, workspace_id, score, state, confidence, confidence_level, trend_30d, verdict, next_action, factors, computed_at";

/**
 * Painel 360º: contagens exatas por estado (sem limite de linhas) e a lista com as avaliações
 * com dados primeiro (até 1000); «pouca informação» vem à parte (até 200), para nunca esconder as outras.
 */
export function useR360Board(type: R360EntityType) {
  const enabled = useR360Enabled();
  const { currentWorkspace } = useWorkspace();
  return useQuery<R360BoardData>({
    queryKey: ["r360", "board", currentWorkspace?.id, type],
    enabled: enabled && !!currentWorkspace?.id,
    staleTime: 60_000,
    queryFn: async () => {
      const ws = currentWorkspace!.id;
      const states: R360State[] = ["risco", "atencao", "saudavel", "sem_dados"];
      const countResults = await Promise.all(states.map((st) =>
        db.from("r360_scores").select("entity_id", { count: "exact", head: true })
          .eq("workspace_id", ws).eq("entity_type", type).eq("state", st)));
      const counts = Object.fromEntries(states.map((st, i) => [st, countResults[i].count ?? 0])) as Record<R360State, number>;

      const [withData, noData] = await Promise.all([
        db.from("r360_scores").select(BOARD_COLUMNS).eq("workspace_id", ws).eq("entity_type", type)
          .neq("state", "sem_dados").order("score", { ascending: true }).limit(1000),
        db.from("r360_scores").select(BOARD_COLUMNS).eq("workspace_id", ws).eq("entity_type", type)
          .eq("state", "sem_dados").order("computed_at", { ascending: false }).limit(200),
      ]);
      if (withData.error) throw withData.error;
      if (noData.error) throw noData.error;
      const rows = [...(withData.data ?? []), ...(noData.data ?? [])] as R360Score[];
      const names = await resolveNames(type, rows.map((r) => r.entity_id));
      return {
        counts,
        rows: rows.filter((r) => names.has(r.entity_id)).map((r) => ({ ...r, dimensions: [], ...names.get(r.entity_id)! })),
      };
    },
  });
}

type NameInfo = { name: string; assigned_to: string | null };

/** Nomes (e responsável) das entidades avaliadas, em blocos de 200 ids. */
async function resolveNames(type: R360EntityType, ids: string[]): Promise<Map<string, NameInfo>> {
  const names = new Map<string, NameInfo>();
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    if (type === "seller") {
      const { data } = await db.from("sales_reps").select("id, name, user_id").in("id", chunk);
      for (const e of (data ?? []) as Array<{ id: string; name: string; user_id: string | null }>) names.set(e.id, { name: e.name, assigned_to: e.user_id });
    } else if (type === "manager") {
      const { data: members } = await supabase.from("workspace_members").select("id, user_id").in("id", chunk);
      const userIds = (members ?? []).map((m) => m.user_id);
      const { data: profiles } = userIds.length
        ? await supabase.from("profiles").select("user_id, full_name, email").in("user_id", userIds)
        : { data: [] as Array<{ user_id: string; full_name: string | null; email: string | null }> };
      const byUser = new Map((profiles ?? []).map((p) => [p.user_id, p.full_name || p.email || "Sem nome"]));
      for (const m of members ?? []) names.set(m.id, { name: byUser.get(m.user_id) ?? "Sem nome", assigned_to: m.user_id });
    } else {
      const table = type === "contact" ? "contacts" : type === "lead" ? "leads" : "companies";
      const { data } = await supabase.from(table as "contacts").select("id, name, assigned_to").in("id", chunk);
      for (const e of (data ?? []) as Array<{ id: string; name: string; assigned_to: string | null }>) names.set(e.id, { name: e.name, assigned_to: e.assigned_to });
    }
  }
  return names;
}

/** Nome de uma entidade (para a página de uma pessoa). */
export function useR360Name(type: R360EntityType, id: string | undefined) {
  return useQuery({
    queryKey: ["r360", "name", type, id],
    enabled: !!id,
    staleTime: 10 * 60_000,
    queryFn: async () => (await resolveNames(type, [id!])).get(id!)?.name ?? "",
  });
}

/** Carteira de uma pessoa: contas avaliadas, piores primeiro. */
export function useR360Portfolio(type: R360EntityType, id: string | undefined) {
  const { currentWorkspace } = useWorkspace();
  return useQuery<R360BoardRow[]>({
    queryKey: ["r360", "portfolio", type, id],
    enabled: !!id && !!currentWorkspace?.id && (type === "seller" || type === "manager"),
    staleTime: 60_000,
    queryFn: async () => {
      let companyIds: string[] = [];
      let contactIds: string[] = [];
      if (type === "manager") {
        const { data: m } = await supabase.from("workspace_members").select("user_id").eq("id", id!).maybeSingle();
        if (!m) return [];
        const { data } = await supabase.from("companies").select("id").eq("workspace_id", currentWorkspace!.id).eq("assigned_to", m.user_id).is("deleted_at", null).limit(1000);
        companyIds = (data ?? []).map((c) => c.id);
      } else {
        const { data: co } = await db.from("companies").select("id").eq("workspace_id", currentWorkspace!.id).eq("sales_rep_id", id).is("deleted_at", null).limit(1000);
        const { data: ct } = await db.from("contacts").select("id").eq("workspace_id", currentWorkspace!.id).eq("sales_rep_id", id).is("deleted_at", null).is("company_id", null).limit(1000);
        companyIds = ((co ?? []) as Array<{ id: string }>).map((c) => c.id);
        contactIds = ((ct ?? []) as Array<{ id: string }>).map((c) => c.id);
      }
      const rows: R360Score[] = [];
      for (const [etype, ids] of [["company", companyIds], ["contact", contactIds]] as const) {
        for (let i = 0; i < ids.length; i += 200) {
          const { data } = await db.from("r360_scores")
            .select("entity_type, entity_id, workspace_id, score, state, confidence, confidence_level, trend_30d, verdict, next_action, factors, computed_at")
            .eq("entity_type", etype).in("entity_id", ids.slice(i, i + 200));
          rows.push(...((data ?? []) as R360Score[]));
        }
      }
      const names = new Map([...(await resolveNames("company", companyIds)), ...(await resolveNames("contact", contactIds))]);
      return rows.filter((r) => names.has(r.entity_id)).map((r) => ({ ...r, dimensions: [], ...names.get(r.entity_id)! }));
    },
  });
}

/** «O que fazer»: cria a tarefa da próxima ação, sem duplicar uma pendente igual. */
export function useR360DoAction() {
  const createTask = useCreateTask();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ type, id, name, action }: { type: R360EntityType; id: string; name: string; action: R360NextAction }) => {
      if (type === "seller" || type === "manager") {
        throw new Error("As tarefas só podem ser criadas para clientes, empresas ou leads.");
      }
      const title = `${action.task} — ${name}`;
      const { data: existing } = await supabase.from("tasks").select("id")
        .eq("workspace_id", currentWorkspace!.id).eq("related_id", id).eq("status", "pending").eq("title", title).limit(1);
      if (existing && existing.length > 0) return { duplicated: true };
      const due = new Date();
      due.setDate(due.getDate() + 1);
      due.setHours(10, 0, 0, 0);
      await createTask.mutateAsync({ related_type: type, related_id: id, title, due_at: due.toISOString(), assigned_to: user?.id });
      // Aprender o que funciona: regista a ação e a nota de partida (falhas não interrompem a tarefa)
      await db.rpc("r360_record_action", { p_type: type, p_id: id, p_kind: action.kind, p_label: action.label }).then(() => undefined, () => undefined);
      return { duplicated: false };
    },
    onSuccess: (r) => {
      if (r.duplicated) toast.info("Essa tarefa já está criada e por fazer");
      else toast.success("Tarefa criada para amanhã às 10:00");
    },
    onError: (e: Error) => toast.error("Não foi possível criar a tarefa", { description: e.message }),
  });
}

// ─── Ecossistema ─────────────────────────────────────────────────────────────

export interface R360EcosystemItem {
  organization: string;
  level: 1 | 2 | 3;
  since: number;
  kind: "contact" | "company";
  state?: R360State | undefined;
  trend?: "a subir" | "a descer" | "estável" | null | undefined;
  indicators?: Array<{ label: string; score: number | null }> | undefined;
}

/** O que outras organizações partilham sobre esta pessoa/empresa, já limitado no servidor ao nível acordado. */
export function useR360Ecosystem(type: R360EntityType, id: string | undefined) {
  const enabled = useR360Enabled();
  return useQuery<R360EcosystemItem[]>({
    queryKey: ["r360", "ecosystem", type, id],
    enabled: enabled && !!id && (type === "contact" || type === "company"),
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await db.rpc("r360_ecosystem", { p_type: type, p_id: id });
      if (error) throw error;
      return (data as R360EcosystemItem[]) ?? [];
    },
  });
}

/** O titular pediu para sair da partilha entre organizações. */
export function useR360EcosystemOptout() {
  const qc = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ type, id }: { type: "contact" | "company"; id: string }) => {
      const { error } = await db.from("r360_ecosystem_optouts")
        .insert({ entity_type: type, entity_id: id, workspace_id: currentWorkspace!.id, created_by: user!.id });
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["r360", "ecosystem"] });
      toast.success("Excluído da partilha entre organizações");
    },
    onError: (e: Error) => toast.error("Não foi possível excluir da partilha", { description: e.message }),
  });
}

export interface R360SharingRow {
  from_workspace: string;
  to_workspace: string;
  level: number;
  indicators: string[];
  legal_basis: string | null;
  legal_confirmed_at: string | null;
}

/** Acordos de partilha que esta organização dá às outras. */
export function useR360Sharing() {
  const { currentWorkspace } = useWorkspace();
  return useQuery<R360SharingRow[]>({
    queryKey: ["r360", "sharing", currentWorkspace?.id],
    enabled: !!currentWorkspace?.id,
    queryFn: async () => {
      const { data, error } = await db.from("r360_sharing").select("*").eq("from_workspace", currentWorkspace!.id);
      if (error) throw error;
      return (data as R360SharingRow[]) ?? [];
    },
  });
}

export function useR360SaveSharing() {
  const qc = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (row: { to_workspace: string; level: number; indicators: string[]; legal_basis: string; legalConfirmed: boolean }) => {
      if (row.level > 0 && (!row.legalConfirmed || row.legal_basis.trim().length < 3)) {
        throw new Error("Para partilhar é preciso indicar a base legal e confirmar que foi validada.");
      }
      const now = new Date().toISOString();
      const { error } = await db.from("r360_sharing").upsert({
        from_workspace: currentWorkspace!.id,
        to_workspace: row.to_workspace,
        level: row.level,
        indicators: row.level === 3 ? row.indicators : [],
        legal_basis: row.level > 0 ? row.legal_basis.trim() : null,
        legal_confirmed_by: row.level > 0 ? user!.id : null,
        legal_confirmed_at: row.level > 0 ? now : null,
        updated_by: user!.id,
        updated_at: now,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["r360", "sharing"] });
      toast.success("Partilha guardada");
    },
    onError: (e: Error) => toast.error("Não foi possível guardar", { description: e.message }),
  });
}

// ─── Afinação do modelo (owner/admin) ────────────────────────────────────────

export interface R360ModelRow {
  weights: Record<string, number>;
  healthy_min: number;
  attention_min: number;
  updated_at: string;
}

export function useR360Model(type: R360EntityType) {
  const { currentWorkspace } = useWorkspace();
  return useQuery<R360ModelRow | null>({
    queryKey: ["r360", "model", currentWorkspace?.id, type],
    enabled: !!currentWorkspace?.id,
    queryFn: async () => {
      const { data, error } = await db.from("r360_models").select("weights, healthy_min, attention_min, updated_at")
        .eq("workspace_id", currentWorkspace!.id).eq("entity_type", type).maybeSingle();
      if (error) throw error;
      return (data as R360ModelRow) ?? null;
    },
  });
}

/** Guarda pesos e limites (validados no servidor), regista a mudança e recalcula esse tipo. */
export function useR360SaveModel() {
  const qc = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  return useMutation({
    mutationFn: async (v: { type: R360EntityType; weights: Record<string, number>; healthy: number; attention: number }) => {
      const { error } = await db.rpc("r360_save_model", {
        p_workspace: currentWorkspace!.id, p_type: v.type, p_weights: v.weights, p_healthy: v.healthy, p_attention: v.attention,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["r360"] });
      toast.success("Modelo guardado. As notas são recalculadas nos próximos minutos.");
    },
    onError: (e: Error) => toast.error("Não foi possível guardar o modelo", { description: e.message }),
  });
}

// ─── Definições do módulo (owner/admin) ──────────────────────────────────────

/** Avaliação da equipa visível a gestores (ligada por defeito). */
export function useR360TeamVisible() {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const qc = useQueryClient();
  const query = useQuery<boolean>({
    queryKey: ["r360", "settings", currentWorkspace?.id],
    enabled: !!currentWorkspace?.id,
    queryFn: async () => {
      const { data, error } = await db.from("r360_settings").select("team_visible").eq("workspace_id", currentWorkspace!.id).maybeSingle();
      if (error) throw error;
      return (data as { team_visible: boolean } | null)?.team_visible ?? true;
    },
  });
  const save = useMutation({
    mutationFn: async (visible: boolean) => {
      const { error } = await db.from("r360_settings").upsert({
        workspace_id: currentWorkspace!.id, team_visible: visible, updated_by: user!.id, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: (_d, visible) => {
      qc.invalidateQueries({ queryKey: ["r360"] });
      toast.success(visible ? "Gestores voltam a ver a avaliação da equipa" : "Avaliação da equipa só visível a donos e administradores");
    },
    onError: (e: Error) => toast.error("Não foi possível guardar", { description: e.message }),
  });
  return { visible: query.data ?? true, save };
}
