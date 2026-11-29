import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";

export type MetaLeadPage = {
  page_id: string;
  page_name: string | null;
  accept_all_forms: boolean;
  default_tags: string[];
  is_active: boolean;
  subscribed_at: string | null;
  token_expires_at: string | null;
  created_at: string;
  create_task: boolean;
  task_due_hours: number;
  check_contacts: boolean;
  create_opportunity: boolean;
  /** A Meta aceitou a subscrição de mensagens desta Página (Messenger e, se houver conta ligada, Instagram). */
  messaging_enabled?: boolean;
  instagram_username?: string | null;
};

export type MetaLeadForm = {
  form_id: string;
  page_id: string;
  form_name: string | null;
  form_status: string | null;
  enabled: boolean;
  tags: string[];
  leads_count: number;
  last_lead_at: string | null;
};

export type MetaLeadPageHealth = {
  page_id: string;
  source: "generic" | "ensi";
  page_name: string | null;
  status: "ok" | "error" | "unknown";
  error_code: number | null;
  checked_at: string | null;
  last_ok_at: string | null;
  failing_since: string | null;
  recovered_total: number;
  last_recovered_at: string | null;
};

export type MetaAccessWarning = { pageId: string; name: string | null; workspace: string | null };

export type MetaLeadAdsStatus = {
  manager: boolean;
  configured: boolean;
  pages: MetaLeadPage[];
  forms: MetaLeadForm[];
  /** Vigilância: estado do acesso de cada Página (verificado a cada 30 minutos). */
  health?: MetaLeadPageHealth[];
  /** Dados públicos para abrir o ecrã de autorização da Meta («Ligar com o Facebook»). */
  oauth: { appId: string; scopes: string[]; graphVersion: string; configId?: string | null } | null;
};

export type MetaLeadAdsAction =
  | { action: "connect"; token?: string; ticket?: string; pageIds?: string[] }
  | { action: "oauth_connect"; code: string; redirectUri: string }
  | { action: "sync_forms"; pageId: string }
  | {
    action: "update_page"; pageId: string; acceptAllForms?: boolean; defaultTags?: string[];
    createTask?: boolean; taskDueHours?: number; checkContacts?: boolean; createOpportunity?: boolean;
  }
  | { action: "update_form"; formId: string; enabled?: boolean; tags?: string[] }
  | { action: "import_leads"; formId: string }
  | { action: "disconnect"; pageId: string };

/** Chama `meta-lead-ads-manage` e devolve a mensagem do servidor quando o pedido é recusado. */
async function callManage<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("meta-lead-ads-manage", { body });
  if (error) {
    let message = "Não foi possível concluir o pedido.";
    try {
      const details = await (error as { context?: Response }).context?.json();
      if (typeof details?.message === "string") message = details.message;
    } catch {
      // mantém a mensagem genérica
    }
    throw new Error(message);
  }
  return data as T;
}

export function useMetaLeadAdsStatus() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: ["meta-lead-ads", workspaceId],
    queryFn: () => callManage<MetaLeadAdsStatus>({ action: "status", workspaceId }),
    enabled: !!workspaceId,
  });
}

export function useMetaLeadAdsAction<T = { ok: boolean }>() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: MetaLeadAdsAction) => {
      if (!workspaceId) throw new Error("Escolha uma organização.");
      return callManage<T>({ ...input, workspaceId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meta-lead-ads", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["meta-leads"] });
    },
  });
}

/** Verifica já o acesso às Páginas desta organização e recupera leads em falta (últimos 7 dias). */
export function useMetaLeadsReconcile() {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("meta-leads-reconcile", { body: { workspaceId: currentWorkspace?.id } });
      if (error) throw new Error("Não foi possível verificar a ligação à Meta. Tente de novo dentro de momentos.");
      return data as { ok: boolean; pages?: { pageId: string; ok: boolean; counts: { recovered: number } }[]; ensi?: { ok: boolean; counts: { recovered: number } } };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meta-lead-ads", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["meta-leads"] });
    },
  });
}
