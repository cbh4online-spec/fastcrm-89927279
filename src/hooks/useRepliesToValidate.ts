import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { classifyReply, REPLY_KIND_ORDER, type ReplyKind } from "@/lib/whatsapp/replyTriage";

export interface ReplyToValidate {
  conversationId: string;
  entityType: "lead" | "contact" | null;
  entityId: string | null;
  name: string;
  phone: string | null;
  lastMessageAt: string | null;
  preview: string;
  kind: ReplyKind;
  /** Rascunho pendente do Auto-Pilot para esta conversa, quando existe. */
  draft: { id: string; body: string } | null;
}

export const REPLIES_TO_VALIDATE_KEY = "whatsapp-replies-to-validate";
const SINCE_DAYS = 7;

/**
 * Conversas WhatsApp individuais em que a última mensagem é da pessoa e ainda não teve resposta,
 * com a triagem da mensagem e o rascunho do Auto-Pilot (se houver). Só leitura.
 */
export function useRepliesToValidate() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: [REPLIES_TO_VALIDATE_KEY, workspaceId],
    enabled: !!workspaceId,
    staleTime: 15_000,
    refetchInterval: 60_000,
    queryFn: async (): Promise<ReplyToValidate[]> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sb = supabase as any;
      const since = new Date(Date.now() - SINCE_DAYS * 24 * 60 * 60_000).toISOString();
      const { data, error } = await sb
        .from("conversations")
        .select(
          `id, external_thread_id, last_message_at, last_message_preview, lead_id, contact_id,
           contact:contacts(id, name, phone, whatsapp_number),
           lead:leads(id, name, phone)`,
        )
        .eq("workspace_id", workspaceId)
        .eq("channel", "whatsapp")
        .eq("last_message_direction", "inbound")
        .in("status", ["open", "pending"])
        .or("channel_metadata->>is_group.is.null,channel_metadata->>is_group.neq.true")
        .gte("last_message_at", since)
        .order("last_message_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rows = (data ?? []) as any[];

      // Rascunhos pendentes do Auto-Pilot. Sem a tabela (migração 0245 por aplicar), segue sem eles.
      const drafts = new Map<string, { id: string; body: string }>();
      if (rows.length > 0) {
        const res = await sb
          .from("ai_reply_drafts")
          .select("id, conversation_id, body, created_at")
          .eq("status", "pending")
          .in("conversation_id", rows.map((r) => r.id))
          .order("created_at", { ascending: true });
        for (const d of res.error ? [] : (res.data ?? [])) {
          if (typeof d.body === "string" && d.body.trim()) drafts.set(d.conversation_id, { id: d.id, body: d.body });
        }
      }

      const list: ReplyToValidate[] = rows.map((r) => {
        const entityType = r.lead?.id ? "lead" : r.contact?.id ? "contact" : null;
        const person = r.lead ?? r.contact ?? null;
        const thread = typeof r.external_thread_id === "string" ? r.external_thread_id.replace(/\D/g, "") : "";
        const phone = r.lead?.phone || r.contact?.whatsapp_number || r.contact?.phone || (thread.length >= 9 ? `+${thread}` : null);
        return {
          conversationId: r.id,
          entityType,
          entityId: person?.id ?? null,
          name: person?.name || phone || "Sem nome",
          phone,
          lastMessageAt: r.last_message_at,
          preview: r.last_message_preview ?? "",
          kind: classifyReply(r.last_message_preview),
          draft: drafts.get(r.id) ?? null,
        };
      });
      const rank = (k: ReplyKind) => REPLY_KIND_ORDER.indexOf(k);
      return list.sort((a, b) => rank(a.kind) - rank(b.kind) || (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""));
    },
  });
}
