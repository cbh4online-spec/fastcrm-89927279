import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import type { TrustedSourceType } from "@/lib/products/trustedSources";

// As tabelas do motor de produtos ainda não constam dos tipos gerados.
const sb = supabase as any;

export interface ProductTrustedSource {
  id: string;
  workspace_id: string;
  domain: string;
  source_type: TrustedSourceType;
  brand: string | null;
  priority: number;
  is_active: boolean;
  notes: string | null;
}

export interface ProductTrustedSourceInput {
  domain: string;
  source_type: TrustedSourceType;
  brand: string | null;
  priority: number;
}

export interface ProductEnrichmentSettings {
  trusted_mode: boolean;
}

const sourcesKey = (ws?: string) => ["product-trusted-sources", ws];
const settingsKey = (ws?: string) => ["product-enrichment-settings", ws];

function describeError(error: { code?: string | undefined; message?: string | undefined }): string {
  if (error.code === "23505") return "Essa fonte já existe para esta marca.";
  if (error.code === "42501") return "Só gestores e administradores podem alterar as fontes de confiança.";
  return error.message ?? "Erro desconhecido";
}

export function useProductTrustedSources() {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  const ws = currentWorkspace?.id;
  const invalidate = () => queryClient.invalidateQueries({ queryKey: sourcesKey(ws) });

  const query = useQuery({
    queryKey: sourcesKey(ws),
    enabled: !!ws,
    queryFn: async (): Promise<ProductTrustedSource[]> => {
      const { data, error } = await sb
        .from("product_trusted_sources")
        .select("id, workspace_id, domain, source_type, brand, priority, is_active, notes")
        .eq("workspace_id", ws)
        .order("priority", { ascending: true })
        .order("domain", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const create = useMutation({
    mutationFn: async (input: ProductTrustedSourceInput) => {
      if (!ws) throw new Error("Workspace não encontrado");
      const { data: auth } = await supabase.auth.getUser();
      const { error } = await sb.from("product_trusted_sources").insert({
        workspace_id: ws,
        domain: input.domain,
        source_type: input.source_type,
        brand: input.brand?.trim() || null,
        priority: input.priority,
        created_by: auth.user?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); toast.success("Fonte de confiança adicionada"); },
    onError: (error: any) => toast.error("Não foi possível adicionar a fonte: " + describeError(error)),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...patch }: { id: string } & Partial<Pick<ProductTrustedSource, "is_active" | "priority">>) => {
      const { error } = await sb.from("product_trusted_sources").update(patch).eq("id", id).eq("workspace_id", ws);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (error: any) => toast.error("Não foi possível atualizar a fonte: " + describeError(error)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from("product_trusted_sources").delete().eq("id", id).eq("workspace_id", ws);
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); toast.success("Fonte de confiança removida"); },
    onError: (error: any) => toast.error("Não foi possível remover a fonte: " + describeError(error)),
  });

  return { ...query, create, update, remove };
}

export function useProductEnrichmentSettings() {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  const ws = currentWorkspace?.id;

  const query = useQuery({
    queryKey: settingsKey(ws),
    enabled: !!ws,
    queryFn: async (): Promise<ProductEnrichmentSettings> => {
      const { data, error } = await sb
        .from("product_enrichment_settings")
        .select("trusted_mode")
        .eq("workspace_id", ws)
        .maybeSingle();
      if (error) throw error;
      // Sem linha, o servidor assume o modo fiável ligado.
      return { trusted_mode: data?.trusted_mode ?? true };
    },
  });

  const setTrustedMode = useMutation({
    mutationFn: async (trusted_mode: boolean) => {
      if (!ws) throw new Error("Workspace não encontrado");
      const { data: auth } = await supabase.auth.getUser();
      const { error } = await sb
        .from("product_enrichment_settings")
        .upsert({ workspace_id: ws, trusted_mode, updated_by: auth.user?.id ?? null }, { onConflict: "workspace_id" });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: settingsKey(ws) }),
    onError: (error: any) => toast.error("Não foi possível guardar: " + describeError(error)),
  });

  return { ...query, setTrustedMode };
}
