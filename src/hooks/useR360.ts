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

export function useR360Alerts(opts?: { type?: R360EntityType; id?: string }) {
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

/** Painel 360º: notas já calculadas + nomes, numa leitura (sem cálculo no browser). */
export function useR360Board(type: R360EntityType) {
  const enabled = useR360Enabled();
  const { currentWorkspace } = useWorkspace();
  return useQuery<R360BoardRow[]>({
    queryKey: ["r360", "board", currentWorkspace?.id, type],
    enabled: enabled && !!currentWorkspace?.id,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await db.from("r360_scores")
        .select("entity_type, entity_id, workspace_id, score, state, confidence, confidence_level, trend_30d, verdict, next_action, factors, computed_at")
        .eq("workspace_id", currentWorkspace!.id).eq("entity_type", type)
        .order("score", { ascending: true, nullsFirst: false }).limit(1000);
      if (error) throw error;
      const rows = (data ?? []) as R360Score[];
      const ids = rows.map((r) => r.entity_id);
      const names = new Map<string, { name: string; assigned_to: string | null }>();
      for (let i = 0; i < ids.length; i += 200) {
        const chunk = ids.slice(i, i + 200);
        const table = type === "contact" ? "contacts" : type === "lead" ? "leads" : "companies";
        const { data: ents } = await supabase.from(table as "contacts")
          .select("id, name, assigned_to").in("id", chunk);
        for (const e of (ents ?? []) as Array<{ id: string; name: string; assigned_to: string | null }>) {
          names.set(e.id, { name: e.name, assigned_to: e.assigned_to });
        }
      }
      return rows
        .filter((r) => names.has(r.entity_id))
        .map((r) => ({ ...r, dimensions: [], ...names.get(r.entity_id)! }));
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
      const title = `${action.task} — ${name}`;
      const { data: existing } = await supabase.from("tasks").select("id")
        .eq("workspace_id", currentWorkspace!.id).eq("related_id", id).eq("status", "pending").eq("title", title).limit(1);
      if (existing && existing.length > 0) return { duplicated: true };
      const due = new Date();
      due.setDate(due.getDate() + 1);
      due.setHours(10, 0, 0, 0);
      await createTask.mutateAsync({ related_type: type, related_id: id, title, due_at: due.toISOString(), assigned_to: user?.id });
      return { duplicated: false };
    },
    onSuccess: (r) => {
      if (r.duplicated) toast.info("Essa tarefa já está criada e por fazer");
      else toast.success("Tarefa criada para amanhã às 10:00");
    },
    onError: (e: Error) => toast.error("Não foi possível criar a tarefa", { description: e.message }),
  });
}
