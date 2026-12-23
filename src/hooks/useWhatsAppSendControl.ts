import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  parseSendHealth, parseSendPreview, parseSendStatus, type LimitsInput, type SendHealth, type SendPreview, type SendStatus,
} from "@/lib/whatsapp/sendControl";

const KEY = "whatsapp-send-control";

/** Estado dos envios do número (pausa e limites). Leve: usado nas faixas de aviso. */
export function useWhatsAppSendStatus(enabled = true) {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: [KEY, workspaceId, "status"],
    enabled: Boolean(workspaceId) && enabled,
    staleTime: 60_000,
    refetchInterval: 120_000,
    queryFn: async (): Promise<SendStatus> => {
      const { data, error } = await supabase.rpc("whatsapp_send_status", { p_workspace_id: workspaceId! });
      if (error) throw new Error(error.message);
      return parseSendStatus(data);
    },
  });
}

/** Painel «Saúde do número»: estado, resposta dos últimos 7 dias e mensagens à espera. */
export function useWhatsAppSendHealth(enabled = true) {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: [KEY, workspaceId, "health"],
    enabled: Boolean(workspaceId) && enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
    queryFn: async (): Promise<SendHealth> => {
      const { data, error } = await supabase.rpc("whatsapp_send_health", { p_workspace_id: workspaceId! });
      if (error) throw new Error(error.message);
      return parseSendHealth(data);
    },
  });
}

/** O que aconteceria a um envio para este número (não reserva nem gasta nada). */
export function useWhatsAppSendPreview(phone: string | null | undefined, enabled = true) {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: [KEY, workspaceId, "preview", phone],
    enabled: Boolean(workspaceId) && Boolean(phone) && enabled,
    staleTime: 15_000,
    retry: 1,
    queryFn: async (): Promise<SendPreview> => {
      const { data, error } = await supabase.rpc("whatsapp_send_preview", { p_workspace_id: workspaceId!, p_phone: phone! });
      if (error) throw new Error(error.message);
      return parseSendPreview(data);
    },
  });
}

function useInvalidate() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  return () => queryClient.invalidateQueries({ queryKey: [KEY, currentWorkspace?.id] });
}

/** Pausa os envios do número. `until` é um instante ISO ou «infinity». Só administradores (validado no servidor). */
export function usePauseWhatsAppSends() {
  const { currentWorkspace } = useWorkspace();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: { until: string; reason: string; blockReplies: boolean }) => {
      const { error } = await supabase.rpc("whatsapp_send_pause", {
        p_workspace_id: currentWorkspace!.id, p_until: input.until, p_reason: input.reason, p_block_replies: input.blockReplies,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Envios em pausa."); },
    onError: (e: Error) => { toast.error("Não foi possível pausar os envios", { description: e.message }); },
    onSettled: invalidate,
  });
}

export function useResumeWhatsAppSends() {
  const { currentWorkspace } = useWorkspace();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async () => {
      // p_until nulo retoma; o tipo gerado não admite null, por isso o parâmetro é omitido do tipo.
      const args = { p_workspace_id: currentWorkspace!.id, p_until: null } as unknown as { p_workspace_id: string; p_until: string };
      const { error } = await supabase.rpc("whatsapp_send_pause", args);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Envios retomados."); },
    onError: (e: Error) => { toast.error("Não foi possível retomar os envios", { description: e.message }); },
    onSettled: invalidate,
  });
}

/** Sobe um degrau da subida gradual (5 conversas novas por dia). O servidor valida a semana e a taxa de resposta. */
export function useRaiseWhatsAppRamp() {
  const { currentWorkspace } = useWorkspace();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("whatsapp_send_ramp_raise", { p_workspace_id: currentWorkspace!.id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Limite de conversas novas aumentado."); },
    onError: (e: Error) => { toast.error("Não foi possível subir o limite", { description: e.message }); },
    onSettled: invalidate,
  });
}

export function useUpdateWhatsAppSendLimits() {
  const { currentWorkspace } = useWorkspace();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: LimitsInput) => {
      const { error } = await supabase.rpc("whatsapp_send_policy_update", {
        p_workspace_id: currentWorkspace!.id,
        p_new_daily_limit: input.newDailyLimit,
        p_new_min_gap_seconds: input.newMinGapMinutes * 60,
        p_cold_gap_days: input.coldGapDays,
        p_followup_daily_limit: input.followupDailyLimit,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Limites guardados."); },
    onError: (e: Error) => { toast.error("Não foi possível guardar os limites", { description: e.message }); },
    onSettled: invalidate,
  });
}
