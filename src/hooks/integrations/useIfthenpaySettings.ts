import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";
import {
  IFTHENPAY_SETTINGS_PUBLIC_COLUMNS,
  parseCredentialsStatus,
  type PaymentCredentialsStatus,
} from "@/lib/payments/credentialStatus";

export interface IfthenpaySettings {
  id: string;
  workspace_id: string;
  is_active: boolean;
  test_mode: boolean;
  mb_entidade: string | null;
  mb_subentidade: string | null;
  enabled_methods: string[];
  expiry_days: number;
  created_at: string;
  updated_at: string;
}

/** Campos que o ecrã pode gravar. As chaves são só de escrita: nunca voltam ao browser. */
export type IfthenpaySettingsPatch = Partial<
  Pick<IfthenpaySettings, "is_active" | "test_mode" | "mb_entidade" | "mb_subentidade" | "enabled_methods" | "expiry_days">
> & Partial<Record<"mb_key" | "mbway_key" | "cc_key" | "payshop_key" | "pix_key", string | null>>;

export type IfthenpayMethod = "multibanco" | "mbway" | "cc" | "payshop" | "pix";

export const IFTHENPAY_METHODS: { id: IfthenpayMethod; label: string }[] = [
  { id: "multibanco", label: "Multibanco (referência)" },
  { id: "mbway", label: "MB WAY" },
  { id: "cc", label: "Cartão de Crédito" },
  { id: "payshop", label: "Payshop" },
  { id: "pix", label: "Pix" },
];

export function useIfthenpaySettings() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const workspaceSlug = currentWorkspace?.slug;
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ["ifthenpay-settings", workspaceId],
    queryFn: async (): Promise<IfthenpaySettings | null> => {
      if (!workspaceId) return null;
      const { data, error } = await (supabase as any)
        .from("ifthenpay_settings")
        .select(IFTHENPAY_SETTINGS_PUBLIC_COLUMNS)
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (error) throw error;
      return data as IfthenpaySettings | null;
    },
    enabled: !!workspaceId,
    staleTime: 30_000,
  });

  const initSettings = useMutation({
    mutationFn: async () => {
      if (!workspaceId) throw new Error("Sem workspace");
      const { data, error } = await (supabase as any)
        .from("ifthenpay_settings")
        .insert({ workspace_id: workspaceId })
        .select(IFTHENPAY_SETTINGS_PUBLIC_COLUMNS)
        .single();
      if (error) throw error;
      return data as IfthenpaySettings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ifthenpay-settings", workspaceId] });
      toast.success("Configuração ifthenpay inicializada");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao inicializar"),
  });

  const updateSettings = useMutation({
    mutationFn: async (patch: IfthenpaySettingsPatch) => {
      if (!workspaceId) throw new Error("Sem workspace");
      const { data, error } = await (supabase as any)
        .from("ifthenpay_settings")
        .update(patch)
        .eq("workspace_id", workspaceId)
        .select(IFTHENPAY_SETTINGS_PUBLIC_COLUMNS)
        .single();
      if (error) throw error;
      return data as IfthenpaySettings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ifthenpay-settings", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["payment-credentials-status", workspaceId] });
      toast.success("Configuração atualizada");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao atualizar"),
  });

  // Estado das chaves (configurada + últimos 4 caracteres), nunca os valores.
  const credentialsQuery = useQuery({
    queryKey: ["payment-credentials-status", workspaceId],
    queryFn: async (): Promise<PaymentCredentialsStatus> => {
      const { data, error } = await (supabase as any).rpc("payment_credentials_status", {
        p_workspace_id: workspaceId,
      });
      if (error) throw error;
      return parseCredentialsStatus(data);
    },
    enabled: !!workspaceId && !!settingsQuery.data,
    staleTime: 30_000,
    retry: false,
  });

  // A nova chave é gerada no servidor e devolvida só nesta resposta, para o admin a
  // colar no backoffice Ifthenpay. Depois disso o ecrã mostra apenas o hint.
  const rotateKey = useMutation({
    mutationFn: async (): Promise<string> => {
      if (!workspaceId) throw new Error("Sem workspace");
      const { data, error } = await (supabase as any).rpc("ifthenpay_rotate_anti_phishing_key", {
        p_workspace_id: workspaceId,
      });
      if (error) throw error;
      if (typeof data !== "string" || data.length < 32) throw new Error("Resposta inválida do servidor");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment-credentials-status", workspaceId] });
      toast.success("Nova chave anti-phishing gerada — atualiza-a no backoffice Ifthenpay!");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro ao gerar chave"),
  });

  // Build callback URL — ifthenpay exige TEMPLATE com placeholders entre [ ]
  // Docs: https://ifthenpay.com/docs/en/guides/callback/
  // Os placeholders são substituídos pela ifthenpay no momento da notificação.
  // NÃO usar URLSearchParams (encodaria os [ ]) e NÃO incluir a anti-phishing key real.
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
  const buildCallbackUrl = () => {
    if (!workspaceSlug) return "";
    const base = `${supabaseUrl}/functions/v1/ifthenpay-callback`;
    // workspace é estático (slug), restantes vêm da ifthenpay via placeholders.
    return (
      `${base}?workspace=${encodeURIComponent(workspaceSlug)}` +
      `&key=[ANTI_PHISHING_KEY]` +
      `&orderId=[ORDER_ID]` +
      `&amount=[AMOUNT]` +
      `&requestId=[REQUEST_ID]` +
      `&payment_datetime=[PAYMENT_DATETIME]`
    );
  };

  const callbackUrl = settingsQuery.data ? buildCallbackUrl() : "";

  // Recent callback logs (admin only, RLS-enforced)
  const logsQuery = useQuery({
    queryKey: ["ifthenpay-callback-logs", workspaceId],
    queryFn: async () => {
      if (!workspaceId) return [];
      const { data, error } = await (supabase as any)
        .from("ifthenpay_callback_logs")
        .select("id, received_at, outcome, error_message, request_ip, query_params")
        .eq("workspace_id", workspaceId)
        .order("received_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as Array<{
        id: string;
        received_at: string;
        outcome: string;
        error_message: string | null;
        request_ip: string | null;
        query_params: Record<string, string>;
      }>;
    },
    enabled: !!workspaceId && !!settingsQuery.data,
    staleTime: 15_000,
  });

  return {
    settings: settingsQuery.data,
    isLoading: settingsQuery.isLoading,
    initSettings,
    updateSettings,
    rotateKey,
    credentials: credentialsQuery.data ?? null,
    credentialsLoading: credentialsQuery.isLoading,
    callbackUrl,
    logs: logsQuery.data ?? [],
    logsLoading: logsQuery.isLoading,
  };
}
