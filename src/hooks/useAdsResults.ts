import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { parseAdsRows } from "@/lib/ads/adsResults";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rpc = (name: string, args: Record<string, unknown>) => (supabase.rpc as any)(name, args);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = (name: string) => (supabase.from as any)(name);

/** Uma linha por formação/campanha (ads_results, calculado no servidor). */
export function useAdsResults(from: string, to: string) {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  return useQuery({
    queryKey: ["ads-results", ws, from, to],
    enabled: !!ws,
    queryFn: async () => {
      const { data, error } = await rpc("ads_results", { p_workspace_id: ws, p_from: from, p_to: to });
      if (error) throw error;
      return parseAdsRows(data);
    },
  });
}

export type AdsLeadRow = {
  id: string; name: string; email: string | null; phone: string | null; status: string; created_at: string;
  first_contacted_at: string | null; awaiting_open: boolean; archived_at: string | null;
  temperature: "quente" | "morna" | "fria" | null; opportunity: "ganha" | "em_negociacao" | "perdida" | null;
  revenue: number | null; origin_ad: string | null; origin_platform: string | null;
};

/** As leads de uma formação/campanha no período (ads_results_leads). */
export function useAdsResultsLeads(label: string | null, from: string, to: string) {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  return useQuery({
    queryKey: ["ads-results-leads", ws, label, from, to],
    enabled: !!ws && !!label,
    queryFn: async () => {
      const { data, error } = await rpc("ads_results_leads", { p_workspace_id: ws, p_label: label, p_from: from, p_to: to });
      if (error) throw error;
      return (data ?? []) as AdsLeadRow[];
    },
  });
}

export type AdSpendEntry = { id: string; month: string; label: string; amount: number; notes: string | null };

export function useAdSpend(month: string) {
  const { currentWorkspace } = useWorkspace();
  const ws = currentWorkspace?.id;
  return useQuery({
    queryKey: ["ad-spend", ws, month],
    enabled: !!ws,
    queryFn: async () => {
      const { data, error } = await table("ad_spend_entries")
        .select("id, month, label, amount, notes")
        .eq("workspace_id", ws)
        .eq("month", month)
        .order("label");
      if (error) throw error;
      return ((data ?? []) as AdSpendEntry[]).map((row) => ({ ...row, amount: Number(row.amount) }));
    },
  });
}

export function useSaveAdSpend() {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { month: string; label: string; amount: number; notes?: string | null | undefined }) => {
      if (!currentWorkspace?.id) throw new Error("Nenhum workspace selecionado");
      const { error } = await table("ad_spend_entries").upsert(
        { workspace_id: currentWorkspace.id, month: input.month, label: input.label.trim(), amount: input.amount, notes: input.notes ?? null },
        { onConflict: "workspace_id,month,label" },
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ad-spend"] });
      queryClient.invalidateQueries({ queryKey: ["ads-results"] });
    },
  });
}

export function useDeleteAdSpend() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await table("ad_spend_entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ad-spend"] });
      queryClient.invalidateQueries({ queryKey: ["ads-results"] });
    },
  });
}
