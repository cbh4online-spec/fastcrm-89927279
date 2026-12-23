import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";

export function useMetaConnections() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;

  return useQuery({
    queryKey: ["meta-connections", workspaceId],
    queryFn: async () => {
      if (!workspaceId) return [];
      const { data, error } = await supabase
        .from("meta_connections" as any)
        .select("*")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!workspaceId,
  });
}

export function useMetaAssets(connectionId?: string) {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;

  return useQuery({
    queryKey: ["meta-assets", workspaceId, connectionId],
    queryFn: async () => {
      if (!workspaceId) return [];
      let query = supabase
        .from("meta_assets" as any)
        .select("*")
        .eq("workspace_id", workspaceId)
        .order("asset_type", { ascending: true });
      if (connectionId) {
        query = query.eq("connection_id", connectionId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!workspaceId,
  });
}

export function useToggleAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      assetId,
      selected,
    }: {
      assetId: string;
      selected: boolean;
    }) => {
      const { error } = await supabase
        .from("meta_assets" as any)
        .update({
          selected_for_use: selected,
          updated_at: new Date().toISOString(),
        })
        .eq("id", assetId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meta-assets"] });
      toast.success("Ativo atualizado");
    },
  });
}

export function useRestrictMetaLeadForms() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;

  return useMutation({
    mutationFn: async ({
      pageId,
      restrict,
    }: {
      pageId: string;
      restrict: boolean;
    }) => {
      if (!workspaceId) throw new Error("Espaço de trabalho indisponível");

      const { data, error } = await supabase
        .from("meta_assets")
        // A coluna só entra nos tipos gerados depois de a migração 0307 ser aplicada.
        .update({
          restrict_lead_forms: restrict,
          updated_at: new Date().toISOString(),
        } as never)
        .eq("id", pageId)
        .eq("workspace_id", workspaceId)
        .eq("asset_type", "page")
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data)
        throw new Error("A página Meta não foi encontrada neste espaço");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["meta-assets", workspaceId],
      });
      toast.success("Receção dos formulários atualizada");
    },
    onError: () => {
      toast.error(
        "Não foi possível guardar a configuração dos formulários desta página",
      );
    },
  });
}

// O login Meta antigo (`meta-oauth-start`) foi desativado (410): a ligação faz-se só em Meta → Formulários.

export function useSyncAssets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      connectionId,
      workspaceId,
    }: {
      connectionId: string;
      workspaceId: string;
    }) => {
      const { data, error } = await supabase.functions.invoke(
        "meta-asset-sync",
        {
          body: { connection_id: connectionId, workspace_id: workspaceId },
        },
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meta-assets"] });
      queryClient.invalidateQueries({ queryKey: ["meta-connections"] });
      toast.success("Ativos sincronizados");
    },
  });
}

export function useInstagramOAuthStart() {
  return useMutation({
    mutationFn: async ({
      workspaceId,
      userId,
    }: {
      workspaceId: string;
      userId: string;
    }) => {
      const { data, error } = await supabase.functions.invoke(
        "instagram-oauth-start",
        {
          body: { workspace_id: workspaceId, user_id: userId },
        },
      );
      if (error) throw error;
      return data;
    },
  });
}

export function useDeleteConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (connectionId: string) => {
      const { error } = await supabase
        .from("meta_connections" as any)
        .delete()
        .eq("id", connectionId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meta-connections"] });
      queryClient.invalidateQueries({ queryKey: ["meta-assets"] });
      toast.success("Ligação removida");
    },
  });
}
