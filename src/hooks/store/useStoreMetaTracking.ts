import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

/** As funções desta migração ainda não estão nos tipos gerados. */
const db = supabase as unknown as {
  rpc(
    name: string,
    args: Record<string, unknown>,
  ): Promise<{ data: unknown; error: Error | null }>;
};

export interface StoreMetaTracking {
  pixel_id: string | null;
  /** O token nunca é devolvido ao browser: só se sabe se existe. */
  has_capi_token: boolean;
}

export interface StoreMetaTrackingInput {
  pixelId: string;
  /** null = manter; "" = remover. */
  capiToken: string | null;
}

const queryKey = (workspaceId?: string) => ["store-meta-tracking", workspaceId];

export function useStoreMetaTracking(workspaceId?: string) {
  return useQuery({
    queryKey: queryKey(workspaceId),
    enabled: !!workspaceId,
    queryFn: async (): Promise<StoreMetaTracking> => {
      const { data, error } = await db.rpc("get_store_meta_tracking", {
        p_workspace_id: workspaceId,
      });
      if (error) throw error;
      return data as StoreMetaTracking;
    },
  });
}

export function useSaveStoreMetaTracking(workspaceId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      pixelId,
      capiToken,
    }: StoreMetaTrackingInput): Promise<StoreMetaTracking> => {
      if (!workspaceId) throw new Error("Workspace não definido");
      const { data, error } = await db.rpc("set_store_meta_tracking", {
        p_workspace_id: workspaceId,
        p_pixel_id: pixelId,
        p_capi_token: capiToken,
      });
      if (error) throw error;
      return data as StoreMetaTracking;
    },
    onSuccess: (data) => {
      qc.setQueryData(queryKey(workspaceId), data);
      void qc.invalidateQueries({
        queryKey: ["store-settings-public", workspaceId],
      });
      toast.success("Medição guardada");
    },
    onError: (error: Error) => {
      toast.error("Erro ao guardar: " + (error?.message || "tente novamente"));
    },
  });
}
