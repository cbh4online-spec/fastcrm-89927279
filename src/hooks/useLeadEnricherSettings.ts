import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { toast } from "sonner";

export interface LeadEnricherSettings {
  id?: string | undefined;
  workspace_id?: string | undefined;
  google_enabled: boolean;
  linkedin_enabled: boolean;
  webscraping_enabled: boolean;
  auto_enrich_enabled: boolean;
  email_validation_enabled: boolean;
  google_places_enabled: boolean;
  nif_lookup_enabled: boolean;
  instagram_enrich_enabled: boolean;
  icp_score_enabled: boolean;
  default_prospecting_tone: string;
  service_offer: string;
  service_pain_points: string;
}

const DEFAULT_SETTINGS: LeadEnricherSettings = {
  google_enabled: true,
  linkedin_enabled: true,
  webscraping_enabled: true,
  auto_enrich_enabled: false,
  email_validation_enabled: false,
  google_places_enabled: false,
  nif_lookup_enabled: false,
  instagram_enrich_enabled: false,
  icp_score_enabled: false,
  default_prospecting_tone: "casual",
  service_offer: "",
  service_pain_points: "",
};

export function useLeadEnricherSettings() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["lead-enricher-settings", currentWorkspace?.id],
    queryFn: async (): Promise<LeadEnricherSettings> => {
      if (!currentWorkspace) return DEFAULT_SETTINGS;

      const { data, error } = await workspaceClient
        .from("lead_enricher_settings" as any)
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (error) throw error;
      if (!data) return DEFAULT_SETTINGS;

      return {
        id: (data as any).id,
        workspace_id: (data as any).workspace_id,
        google_enabled: (data as any).google_enabled,
        linkedin_enabled: (data as any).linkedin_enabled,
        webscraping_enabled: (data as any).webscraping_enabled,
        auto_enrich_enabled: (data as any).auto_enrich_enabled,
        email_validation_enabled: (data as any).email_validation_enabled,
        google_places_enabled: (data as any).google_places_enabled ?? false,
        nif_lookup_enabled: (data as any).nif_lookup_enabled ?? false,
        instagram_enrich_enabled: (data as any).instagram_enrich_enabled ?? false,
        icp_score_enabled: (data as any).icp_score_enabled ?? false,
        default_prospecting_tone: (data as any).default_prospecting_tone ?? "casual",
        service_offer: (data as any).service_offer ?? "",
        service_pain_points: (data as any).service_pain_points ?? "",
      };
    },
    enabled: !!currentWorkspace,
  });

  const updateSettings = useMutation({
    mutationFn: async (updates: Partial<LeadEnricherSettings>) => {
      if (!currentWorkspace) throw new Error("No workspace");

      const { data: existing } = await workspaceClient
        .from("lead_enricher_settings" as any)
        .select("id")
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (existing) {
        const { error } = await workspaceClient
          .from("lead_enricher_settings" as any)
          .update(updates as any)
          .eq("workspace_id", currentWorkspace.id);
        if (error) throw error;
      } else {
        const { error } = await workspaceClient
          .from("lead_enricher_settings" as any)
          .insert({ workspace_id: currentWorkspace.id, ...updates } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lead-enricher-settings", currentWorkspace?.id] });
      console.log('[ENRICHER] Settings updated');
      toast.success("Configurações guardadas");
    },
    onError: (error) => {
      console.warn('[ENRICHER] SETTINGS_UPDATE_FAILED', error.message);
      toast.error(`Erro ao guardar: ${error.message}`);
    },
  });

  return {
    settings: query.data ?? DEFAULT_SETTINGS,
    isLoading: query.isLoading,
    updateSettings,
  };
}
