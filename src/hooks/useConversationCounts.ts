import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import type { ConversationChannel, ConversationStatus } from "@/hooks/useConversations";

/**
 * Canais aceites pela base de dados (regra de validação de conversations.channel).
 * A ordem é a dos botões na Caixa de Entrada.
 */
export const INBOX_CHANNELS: ConversationChannel[] = [
  "email", "whatsapp", "instagram", "messenger", "facebook", "sms", "live_chat", "web_widget", "phone", "other",
];

export interface ConversationCounts {
  total: number;
  /** Conversas com mensagens por ler (não o número de mensagens). */
  unread: number;
  byChannel: Partial<Record<ConversationChannel, number>>;
}

interface CountFilters {
  status?: ConversationStatus | undefined;
  lastMessageDirection?: "inbound" | "outbound" | undefined;
}

/**
 * Contagens exatas feitas no servidor (count: exact, sem trazer linhas), para os números
 * dos botões e do cabeçalho não ficarem presos ao máximo de 1000 linhas por consulta.
 * A chave começa por "conversations" para ser refrescada pelas mesmas invalidações da lista.
 */
export function useConversationCounts(filters?: CountFilters) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useQuery({
    queryKey: ["conversations", currentWorkspace?.id, "counts", filters ?? {}],
    enabled: !!currentWorkspace?.id,
    staleTime: 15_000,
    queryFn: async (): Promise<ConversationCounts> => {
      const base = (extra?: (q: any) => any) => {
        let q: any = workspaceClient
          .from("conversations")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", currentWorkspace!.id);
        if (filters?.status !== undefined) q = q.eq("status", filters.status);
        if (filters?.lastMessageDirection) q = q.eq("last_message_direction", filters.lastMessageDirection);
        return extra ? extra(q) : q;
      };
      const [total, unread, ...perChannel] = await Promise.all([
        base(),
        base((q) => q.gt("unread_count", 0)),
        ...INBOX_CHANNELS.map((ch) => base((q) => q.eq("channel", ch))),
      ]);
      const failed = [total, unread, ...perChannel].find((r: any) => r.error);
      if (failed) throw failed.error;
      const byChannel: Partial<Record<ConversationChannel, number>> = {};
      INBOX_CHANNELS.forEach((ch, i) => { byChannel[ch] = perChannel[i].count ?? 0; });
      return { total: total.count ?? 0, unread: unread.count ?? 0, byChannel };
    },
  });
}
