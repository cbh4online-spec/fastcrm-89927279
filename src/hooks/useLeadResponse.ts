import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";

// Tabela/RPCs da migração 0195 (ainda fora dos tipos gerados)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export interface LeadResponseStats {
  days: number;
  by_day: { day: string; total: number; inbound: number }[];
  total: number;
  inbound: number;
  inbound_contacted: number;
  median_minutes: number | null;
  within_1h: number;
  within_24h: number;
  timed: number;
  waiting_under_24h: number;
  pending_over_24h_count: number;
  pending_over_24h: {
    id: string;
    name: string | null;
    source: string | null;
    created_at: string;
    assigned_to: string | null;
    assignee_name: string | null;
  }[];
  unassigned: number;
}

export interface LeadRoutingSettings {
  workspace_id: string;
  enabled: boolean;
  member_user_ids: string[];
  notify_assignee: boolean;
}

export function useLeadResponseStats(days: number) {
  const { currentWorkspace } = useWorkspace();
  return useQuery({
    queryKey: ["lead-response-stats", currentWorkspace?.id, days],
    enabled: !!currentWorkspace?.id,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await db.rpc("lead_response_stats", { p_workspace: currentWorkspace!.id, p_days: days });
      if (error) throw error;
      return data as LeadResponseStats;
    },
  });
}

export function useLeadRouting() {
  const { currentWorkspace } = useWorkspace();
  return useQuery({
    queryKey: ["lead-routing", currentWorkspace?.id],
    enabled: !!currentWorkspace?.id,
    queryFn: async () => {
      const { data, error } = await db
        .from("lead_routing_settings")
        .select("workspace_id, enabled, member_user_ids, notify_assignee")
        .eq("workspace_id", currentWorkspace!.id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as LeadRoutingSettings | null;
    },
  });
}

export function useSaveLeadRouting() {
  const { currentWorkspace } = useWorkspace();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { enabled: boolean; members: string[]; notify: boolean }) => {
      const { error } = await db.rpc("save_lead_routing", {
        p_workspace: currentWorkspace!.id,
        p_enabled: input.enabled,
        p_members: input.members,
        p_notify: input.notify,
      });
      if (error) throw error;
    },
    onSuccess: (_d, input) => {
      toast.success(input.enabled ? "Distribuição automática ligada" : "Distribuição automática desligada");
      qc.invalidateQueries({ queryKey: ["lead-routing"] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Não foi possível guardar"),
  });
}

/** «25 min», «3 h 10 min», «2 dias» */
export function formatMinutes(min: number | null | undefined): string {
  if (min == null || !Number.isFinite(min)) return "—";
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  if (m < 1440) {
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h} h ${r} min` : `${h} h`;
  }
  const d = Math.round(m / 1440);
  return `${d} ${d === 1 ? "dia" : "dias"}`;
}
