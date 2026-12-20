import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { publicStoreProducts } from "@/lib/store/publicStoreProducts";
import {
  parseTemplateConfig,
  resolveStorefrontConfig,
  type PreviewRequest,
  type StoreTemplateConfig,
  type TemplateRowState,
} from "@/lib/store/templates/storeTemplates";

// store_template_configs e as RPCs ainda não estão nos tipos gerados do Supabase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

export interface StoreTemplateRow extends TemplateRowState {
  workspace_id: string;
  draft_updated_at: string | null;
}

export const storeTemplateKeys = {
  admin: (ws: string | undefined) => ["store-template-admin", ws] as const,
  public: (ws: string | undefined) => ["store-template-public", ws] as const,
  preview: (ws: string | undefined) => ["store-template-preview", ws] as const,
};

/** Backoffice: linha do workspace (membros leem via RLS). null = ainda sem template. */
export function useStoreTemplateAdmin(workspaceId: string | undefined) {
  return useQuery({
    queryKey: storeTemplateKeys.admin(workspaceId),
    enabled: !!workspaceId,
    queryFn: async (): Promise<StoreTemplateRow | null> => {
      const { data, error } = await sb
        .from("store_template_configs")
        .select("workspace_id, draft, draft_updated_at, published, published_at")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (error) throw error;
      return (data as StoreTemplateRow | null) ?? null;
    },
  });
}

/**
 * Backoffice: um produto publicado da loja (slug ou id) para pré-visualizar a página de produto.
 * null = a loja ainda não tem produtos publicados.
 */
export function useStoreTemplateSampleProduct(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["store-template-sample-product", workspaceId],
    enabled: !!workspaceId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await publicStoreProducts()
        .select("id, store_slug")
        .eq("workspace_id", workspaceId!)
        .eq("store_published", true)
        .eq("status", "active")
        .eq("ai_commerce_gate_blocked", false)
        .order("store_featured", { ascending: false, nullsFirst: false })
        .order("id")
        .limit(1);
      if (error) throw error;
      const row = data?.[0] as { id: string; store_slug: string | null } | undefined;
      return row ? row.store_slug || row.id : null;
    },
  });
}

/** Guarda o rascunho (nunca toca na versão publicada: o gatilho da base garante-o). */
export function useSaveStoreTemplateDraft(workspaceId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ config, exists }: { config: StoreTemplateConfig; exists: boolean }) => {
      if (!workspaceId) throw new Error("Sem workspace");
      const draft = parseTemplateConfig(config);
      const q = exists
        ? sb.from("store_template_configs").update({ draft }).eq("workspace_id", workspaceId)
        : sb.from("store_template_configs").insert({ workspace_id: workspaceId, draft });
      const { error } = await q;
      if (error) throw error;
      return draft;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: storeTemplateKeys.admin(workspaceId) });
      qc.invalidateQueries({ queryKey: storeTemplateKeys.preview(workspaceId) });
    },
  });
}

/** Publica o rascunho; recusa se a publicação mudou desde que o utilizador a viu. */
export function usePublishStoreTemplate(workspaceId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (expectedPublishedAt: string | null) => {
      if (!workspaceId) throw new Error("Sem workspace");
      const { data, error } = await sb.rpc("publish_store_template", {
        p_workspace_id: workspaceId,
        p_expected_published_at: expectedPublishedAt,
      });
      if (error) throw error;
      return data as string;
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: storeTemplateKeys.admin(workspaceId) });
      qc.invalidateQueries({ queryKey: storeTemplateKeys.public(workspaceId) });
    },
  });
}

export function publishErrorMessage(error: unknown): string {
  const e = error as { code?: string | undefined; message?: string | undefined } | null;
  if (e?.code === "40001") return "A configuração publicada mudou entretanto. Recarregue a página e confirme de novo.";
  if (e?.code === "42501") return "Não tem permissão para publicar o template desta loja.";
  if (e?.code === "P0002") return "Guarde primeiro um rascunho.";
  return e?.message || "Não foi possível publicar. Tente novamente.";
}

/**
 * Loja pública: configuração do template.
 * - Normal: só a versão publicada (RPC pública).
 * - Pré-visualização (`?template_preview=draft`): lê o rascunho diretamente da tabela,
 *   o que só funciona para membros com sessão (RLS); caso contrário fica a publicada.
 */
export function useStorefrontTemplate(workspaceId: string | undefined, preview: PreviewRequest) {
  const publishedQ = useQuery({
    queryKey: storeTemplateKeys.public(workspaceId),
    enabled: !!workspaceId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await sb.rpc("get_public_store_template", { p_workspace_id: workspaceId });
      // Falha suave: se a função ainda não existir (migração por aplicar), a loja fica como está.
      if (error) return null;
      return (data ?? null) as unknown;
    },
  });
  const draftQ = useQuery({
    queryKey: storeTemplateKeys.preview(workspaceId),
    enabled: !!workspaceId && preview.enabled,
    queryFn: async () => {
      const { data, error } = await sb
        .from("store_template_configs")
        .select("draft")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (error) return { allowed: false, draft: null as unknown };
      if (data) return { allowed: true, draft: data.draft as unknown };
      // Sem rascunho visível: com sessão pré-visualiza o template com a configuração por
      // omissão (não revela nada que não seja público); sem sessão fica a versão publicada.
      const { data: session } = await supabase.auth.getSession();
      return { allowed: !!session?.session, draft: null as unknown };
    },
  });

  const isLoading = publishedQ.isLoading || (preview.enabled && draftQ.isLoading);
  const previewAllowed = preview.enabled && !!draftQ.data?.allowed;
  const resolved = resolveStorefrontConfig({
    published: publishedQ.data,
    draft: previewAllowed ? draftQ.data!.draft : undefined,
    preview: previewAllowed ? preview : { enabled: false },
  });
  return {
    ...resolved,
    isLoading,
    /** Pediu pré-visualização mas não tem acesso ao rascunho (sem sessão ou não é membro). */
    previewDenied: preview.enabled && !draftQ.isLoading && !previewAllowed,
  };
}
