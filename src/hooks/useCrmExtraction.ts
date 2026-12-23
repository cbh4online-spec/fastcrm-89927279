// Sugestões CRM tiradas de mensagens: leitura (RLS: membros do workspace) e ações pela rota
// /api/public/crm-message-extract. O browser nunca escreve nas tabelas CRM nem nas sugestões diretamente.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type {
  ExtractionKind,
  ExtractionSuggestion,
} from "@/lib/inbox/crmExtraction";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any; // tabelas novas (0309) ainda fora dos tipos gerados

async function invoke(body: Record<string, unknown>) {
  const { data: auth } = await supabase.auth.getSession();
  const token = auth.session?.access_token;
  if (!token) throw new Error("A sessão terminou. Entre novamente.");
  let res: Response;
  try {
    res = await fetch("/api/public/crm-message-extract", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Não foi possível falar com o servidor.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.error)
    throw new Error(data?.message || "Não foi possível concluir o pedido.");
  return data;
}

export const crmExtractionKey = (conversationId: string | null) =>
  ["crm-extraction", conversationId] as const;

export function useCrmExtractionSuggestions(conversationId: string | null) {
  return useQuery({
    queryKey: crmExtractionKey(conversationId),
    enabled: !!conversationId,
    queryFn: async (): Promise<ExtractionSuggestion[]> => {
      const { data, error } = await db
        .from("crm_extraction_suggestions")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) {
        // Migração 0309 por aplicar: o painel fica vazio em vez de partir a Caixa de Entrada.
        if (/crm_extraction_suggestions/.test(error.message ?? "")) return [];
        throw error;
      }
      return data ?? [];
    },
  });
}

export function useAnalyzeForCrm(conversationId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) =>
      invoke({ action: "analyze", conversationId, messageId }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: crmExtractionKey(conversationId) }),
  });
}

export function useDecideCrmSuggestion(conversationId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      suggestionId: string;
      decision: "accept" | "reject";
      edits?: Record<string, string | number | null>;
    }) => invoke({ action: "decide", ...vars }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: crmExtractionKey(conversationId) });
      if (data?.table === "tasks")
        qc.invalidateQueries({ queryKey: ["tasks"] });
      if (data?.table === "opportunities")
        qc.invalidateQueries({ queryKey: ["opportunities"] });
      if (data?.table === "companies")
        qc.invalidateQueries({ queryKey: ["companies"] });
      if (data?.table === "contacts")
        qc.invalidateQueries({ queryKey: ["contacts"] });
    },
  });
}

export interface CrmExtractionSettings {
  workspace_id: string;
  enabled: boolean;
  channels: string[];
  include_groups: boolean;
  allowed_group_ids: string[];
  entity_types: ExtractionKind[];
  min_confidence: number;
}

export function useCrmExtractionSettings(
  workspaceId: string | null | undefined,
) {
  return useQuery({
    queryKey: ["crm-extraction-settings", workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<CrmExtractionSettings | null> => {
      const { data, error } = await db
        .from("crm_extraction_settings")
        .select("*")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (error) return null;
      return data;
    },
  });
}

/** Só gestores e administradores conseguem gravar (RLS); os outros recebem a recusa da base. */
export function useSaveCrmExtractionSettings(
  workspaceId: string | null | undefined,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<CrmExtractionSettings>) => {
      const { data: u } = await supabase.auth.getUser();
      const { error } = await db
        .from("crm_extraction_settings")
        .upsert(
          {
            workspace_id: workspaceId,
            ...patch,
            updated_by: u.user?.id ?? null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "workspace_id" },
        );
      if (error)
        throw new Error(
          "Só gestores e administradores podem alterar estas definições.",
        );
    },
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["crm-extraction-settings", workspaceId],
      }),
  });
}
