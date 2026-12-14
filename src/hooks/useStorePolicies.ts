import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { EMPTY_STORE_POLICIES, parseStorePolicies, storePoliciesPayload, type StorePolicies } from "@/lib/store/storePolicies";
import { isMissingColumnError } from "@/lib/store/storeShipping";

const sb = supabase as any;

/**
 * Condições da loja indicada, para a loja pública (get_public_store_policies, só dessa loja).
 * Falha suave: sem função (migração por aplicar) ou erro → tudo «por indicar».
 */
export function usePublicStorePolicies(workspaceId: string | null | undefined) {
  return useQuery({
    queryKey: ["store-policies-public", workspaceId],
    enabled: !!workspaceId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<{ policies: StorePolicies; available: boolean }> => {
      const { data, error } = await sb.rpc("get_public_store_policies", { p_workspace_id: workspaceId });
      if (error) return { policies: EMPTY_STORE_POLICIES, available: false };
      return { policies: parseStorePolicies(data), available: true };
    },
  });
}

/** Condições da loja do workspace atual (backoffice). */
export function useStorePolicies(workspaceId: string | null | undefined) {
  return useQuery({
    queryKey: ["store-policies", workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<{ policies: StorePolicies; migrationMissing: boolean }> => {
      const { data, error } = await sb.from("store_settings").select("store_policies").eq("workspace_id", workspaceId).maybeSingle();
      if (error) {
        if (isMissingColumnError(error)) return { policies: EMPTY_STORE_POLICIES, migrationMissing: true };
        throw error;
      }
      return { policies: parseStorePolicies(data?.store_policies), migrationMissing: false };
    },
  });
}

export function useSaveStorePolicies(workspaceId: string | null | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (policies: StorePolicies) => {
      if (!workspaceId) throw new Error("Workspace não definido");
      // Só este campo da linha da loja do workspace atual (as outras definições não são tocadas)
      const { error } = await sb
        .from("store_settings")
        .upsert({ workspace_id: workspaceId, store_policies: storePoliciesPayload(policies) }, { onConflict: "workspace_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["store-policies", workspaceId] });
      qc.invalidateQueries({ queryKey: ["store-policies-public", workspaceId] });
      toast.success("Condições da loja guardadas");
    },
    onError: (e: any) =>
      toast.error(
        isMissingColumnError(e)
          ? "Para guardar estas condições é preciso aplicar a migração 0252 na base de dados."
          : "Erro ao guardar: " + (e?.message || "tente novamente"),
      ),
  });
}
