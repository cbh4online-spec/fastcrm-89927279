import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { emitKernelEvent } from "@/lib/kernelEmitter";
import { toast } from "sonner";

export interface StoreSettings {
  id: string;
  workspace_id: string;
  store_name: string | null;
  store_description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  primary_color: string;
  accent_color: string;
  footer_text: string | null;
  show_categories: boolean;
  show_search: boolean;
  hide_out_of_stock?: boolean | undefined;
  notification_email: string | null;
  store_slug: string | null;
  custom_domain: string | null;
  facebook_pixel_id?: string | null | undefined;
  prices_include_vat: boolean;
  vat_rate: number;
  /** Lido só por `enabledStorePaymentMethods`/`publicPaymentLabels`. */
  payment_methods?: unknown;
  seller_legal_name?: string | null | undefined;
  seller_tax_id?: string | null | undefined;
  c2c_enabled: boolean;
  c2c_seller_approval_required: boolean;
  c2c_listing_moderation_required: boolean;
  c2c_default_commission_rate: number;
  c2c_payout_minimum_amount: number;
  c2c_payout_manual_mode: boolean;
  c2c_allow_mixed_cart: boolean;
  created_at: string;
  updated_at: string;
}

export function useStoreSettings(workspaceId?: string) {
  const { currentWorkspace } = useWorkspace();
  const wsId = workspaceId || currentWorkspace?.id;

  return useQuery({
    queryKey: ["store-settings", wsId],
    queryFn: async () => {
      if (!wsId) return null;
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("workspace_id", wsId)
        .maybeSingle();
      if (error) throw error;
      return data as StoreSettings | null;
    },
    enabled: !!wsId,
  });
}

/** Public version that doesn't require WorkspaceContext */
export function usePublicStoreSettings(workspaceId: string) {
  return useQuery({
    queryKey: ["store-settings-public", workspaceId],
    queryFn: async () => {
      if (!workspaceId) return null;
      const { data, error } = await (supabase as any)
        .from("public_store_settings")
        .select("*")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (error) throw error;
      return data as StoreSettings | null;
    },
    enabled: !!workspaceId,
  });
}

export function useUpsertStoreSettings() {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Partial<StoreSettings>) => {
      if (!currentWorkspace?.id) throw new Error("No workspace");

      const { data, error } = await supabase
        .from("store_settings")
        .upsert(
          {
            workspace_id: currentWorkspace.id,
            ...settings,
            updated_at: new Date().toISOString(),
          } as never,
          { onConflict: "workspace_id" }
        )
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      console.log(`[STORE-SETTINGS] STORE_UPDATED workspace=${currentWorkspace?.id}`);
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'SETTINGS.STORE_UPDATED',
          entity_kind: 'store_settings',
          entity_id: data.id,
          source_module: 'admin-settings',
        });
      }
      toast.success("Configurações da loja guardadas");
    },
    onError: (error) => {
      console.warn('[STORE-SETTINGS] UPDATE_FAILED', error.message);
      toast.error("Erro ao guardar: " + error.message);
    },
  });
}
