import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface ScheduledWhatsAppMessage {
  id: string;
  workspace_id: string;
  created_by: string;
  conversation_id: string | null;
  contact_id: string | null;
  lead_id: string | null;
  to_phone: string;
  body: string;
  media_url: string | null;
  media_mime_type: string | null;
  scheduled_at: string;
  timezone: string;
  status: "pending" | "sent" | "failed" | "cancelled";
  attempts: number;
  last_error: string | null;
  sent_at: string | null;
  external_message_id: string | null;
  metadata: Record<string, unknown>;
  target_type?: "contact" | "lead" | "group" | undefined;
  group_id?: string | null | undefined;
  reply_to_message_id?: string | null | undefined;
  created_at: string;
  updated_at: string;
}

export type ScheduleStatusFilter = "all" | "pending" | "sent" | "failed" | "cancelled";

export function useScheduledWhatsAppMessages(status: ScheduleStatusFilter = "all", enabled = true) {
  const { currentWorkspace } = useWorkspace();
  return useQuery({
    queryKey: ["whatsapp-scheduled", currentWorkspace?.id, status],
    enabled: enabled && !!currentWorkspace?.id,
    staleTime: 15_000,
    queryFn: async () => {
      let q = (supabase as any)
        .from("whatsapp_scheduled_messages")
        .select("*")
        .eq("workspace_id", currentWorkspace!.id)
        .order("scheduled_at", { ascending: true })
        .limit(200);
      if (status !== "all") q = q.eq("status", status);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as ScheduledWhatsAppMessage[];
    },
  });
}

/** Agendadas (pendentes) e falhadas desta conversa ou deste grupo, para mostrar no fim da conversa. */
export function useConversationScheduledMessages(conversationId: string | null, groupId?: string | null) {
  const { currentWorkspace } = useWorkspace();
  return useQuery({
    queryKey: ["whatsapp-scheduled", currentWorkspace?.id, "conversation", conversationId, groupId ?? null],
    enabled: !!conversationId && !!currentWorkspace?.id,
    staleTime: 15_000,
    refetchInterval: 60_000,
    queryFn: async () => {
      const safeGroup = groupId && /^[\w@.-]+-group$/.test(groupId) ? groupId : null;
      let q = (supabase as any)
        .from("whatsapp_scheduled_messages")
        .select("*")
        .eq("workspace_id", currentWorkspace!.id)
        .in("status", ["pending", "failed"]);
      q = safeGroup
        ? q.or(`conversation_id.eq.${conversationId},group_id.eq."${safeGroup}"`)
        : q.eq("conversation_id", conversationId);
      const { data, error } = await q.order("scheduled_at", { ascending: true }).order("id", { ascending: true }).limit(50);
      if (error) throw error;
      return (data || []) as ScheduledWhatsAppMessage[];
    },
  });
}

/** Altera o texto e a hora de uma mensagem agendada que ainda está pendente e por reservar. */
export function useUpdateScheduledMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; body: string; scheduled_at: string }) => {
      const { data, error } = await (supabase as any)
        .from("whatsapp_scheduled_messages")
        .update({ body: input.body, scheduled_at: input.scheduled_at })
        .eq("id", input.id)
        .eq("status", "pending")
        .filter("metadata->>browser_state", "is", null)
        .select("id,status");
      if (error) throw error;
      if (!data?.length) throw new Error("Esta mensagem já não pode ser editada: já foi enviada, cancelada ou está a ser enviada.");
      if (data[0].status !== "pending") throw new Error("A mensagem foi cancelada: este contacto tem pausa de contacto.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["whatsapp-scheduled"] });
      toast.success("Mensagem agendada atualizada");
    },
  });
}

export interface ScheduleMessageInput {
  to_phone: string;
  body: string;
  scheduled_at: string;
  conversation_id?: string | null | undefined;
  contact_id?: string | null | undefined;
  lead_id?: string | null | undefined;
  media_url?: string | null | undefined;
  media_mime_type?: string | null | undefined;
  timezone?: string | undefined;
  /** Destino de grupo: `group_id` termina em `-group` e não há lead nem contacto. */
  target_type?: "contact" | "lead" | "group" | undefined;
  group_id?: string | null | undefined;
  /** messageId da Z-API da mensagem a citar. */
  reply_to_message_id?: string | null | undefined;
  /** Dados extra (por exemplo a ficha de origem e quem despacha o envio). */
  metadata?: Record<string, unknown> | undefined;
}

export function useScheduleWhatsAppMessage() {
  const qc = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: ScheduleMessageInput) => {
      if (!currentWorkspace?.id || !user?.id) throw new Error("Sem workspace ou utilizador");
      if (!input.to_phone || !input.body || !input.scheduled_at) {
        throw new Error("Telefone, mensagem e data são obrigatórios");
      }
      if (new Date(input.scheduled_at).getTime() <= Date.now()) {
        throw new Error("A data deve ser futura");
      }
      const { data, error } = await (supabase as any)
        .from("whatsapp_scheduled_messages")
        .insert({
          workspace_id: currentWorkspace.id,
          created_by: user.id,
          to_phone: input.to_phone,
          body: input.body,
          scheduled_at: input.scheduled_at,
          conversation_id: input.conversation_id ?? null,
          contact_id: input.contact_id ?? null,
          lead_id: input.lead_id ?? null,
          media_url: input.media_url ?? null,
          media_mime_type: input.media_mime_type ?? null,
          timezone: input.timezone ?? "Europe/Lisbon",
          ...(input.target_type ? { target_type: input.target_type } : {}),
          ...(input.group_id ? { group_id: input.group_id } : {}),
          ...(input.reply_to_message_id ? { reply_to_message_id: input.reply_to_message_id } : {}),
          ...(input.metadata ? { metadata: input.metadata } : {}),
        })
        .select()
        .single();
      if (error) throw error;
      // A base de dados cancela na hora os agendamentos para leads em pausa de contacto.
      // Sem este controlo, a pessoa via «Mensagem agendada» e a mensagem nunca saía.
      if ((data as ScheduledWhatsAppMessage).status === "cancelled") {
        qc.invalidateQueries({ queryKey: ["whatsapp-scheduled"] });
        throw new Error("A mensagem não foi agendada: esta lead tem pausa de contacto.");
      }
      return data as ScheduledWhatsAppMessage;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["whatsapp-scheduled"] });
      toast.success("Mensagem agendada");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao agendar"),
  });
}

export function useCancelScheduledMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await (supabase as any)
        .from("whatsapp_scheduled_messages")
        .update({ status: "cancelled" })
        .eq("id", id)
        .eq("status", "pending")
        .select("id");
      if (error) throw error;
      // Sem linha alterada, a mensagem já não estava pendente (enviada ou a sair neste momento).
      if (!data?.length) throw new Error("Esta mensagem já não pode ser cancelada: já foi enviada ou está a ser enviada.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["whatsapp-scheduled"] });
      toast.success("Agendamento cancelado");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao cancelar"),
  });
}

export function useDeleteScheduledMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("whatsapp_scheduled_messages")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["whatsapp-scheduled"] });
      toast.success("Agendamento removido");
    },
  });
}
