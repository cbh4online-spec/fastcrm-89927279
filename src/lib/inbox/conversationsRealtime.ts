import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Tempo mínimo entre duas leituras da lista pedidas por atualizações em tempo real. */
export const CONVERSATIONS_REFRESH_MS = 1000;

const pendingRefresh = new WeakMap<
  QueryClient,
  ReturnType<typeof setTimeout>
>();

/**
 * Pede uma nova leitura das conversas. Vários pedidos seguidos (uma mensagem altera a mensagem,
 * a conversa e os contadores) dão origem a uma só leitura.
 */
export function scheduleConversationsRefresh(queryClient: QueryClient): void {
  if (pendingRefresh.has(queryClient)) return;
  pendingRefresh.set(
    queryClient,
    setTimeout(() => {
      pendingRefresh.delete(queryClient);
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    }, CONVERSATIONS_REFRESH_MS),
  );
}

interface SharedSubscription {
  users: number;
  close: () => void;
}

const subscriptions = new WeakMap<
  QueryClient,
  Map<string, SharedSubscription>
>();

function openSubscription(
  workspaceId: string,
  queryClient: QueryClient,
): SharedSubscription {
  const channel = supabase
    .channel(`conversations-realtime-${workspaceId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "conversations",
        filter: `workspace_id=eq.${workspaceId}`,
      },
      (payload) => {
        scheduleConversationsRefresh(queryClient);

        // Regista no kernel as conversas novas e alteradas.
        if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
          const row = payload.new as {
            id: string;
            channel: string;
            status: string;
            lead_id: string | null;
            updated_at: string;
          };
          import("@/lib/kernelEmitter").then(({ emitKernelEvent }) => {
            emitKernelEvent({
              workspace_id: workspaceId,
              type:
                payload.eventType === "INSERT"
                  ? "CONVERSATION.RECEIVED"
                  : "CONVERSATION.UPDATED",
              entity_kind: "conversation",
              entity_id: row.id,
              payload: {
                channel: row.channel,
                status: row.status,
                lead_id: row.lead_id,
              },
              source_module: "comm-inbox",
              idempotency_key: `conv-${row.id}-${payload.eventType}-${row.updated_at}`,
            });
          });
        }
      },
    )
    .subscribe();
  return { users: 0, close: () => void supabase.removeChannel(channel) };
}

/**
 * Atualizações em tempo real das conversas de um workspace. Há uma só ligação por workspace,
 * partilhada por todos os componentes que leem conversas; fecha quando o último sai.
 */
export function subscribeToConversations(
  workspaceId: string,
  queryClient: QueryClient,
): () => void {
  let byWorkspace = subscriptions.get(queryClient);
  if (!byWorkspace) subscriptions.set(queryClient, (byWorkspace = new Map()));
  let shared = byWorkspace.get(workspaceId);
  if (!shared)
    byWorkspace.set(
      workspaceId,
      (shared = openSubscription(workspaceId, queryClient)),
    );
  shared.users += 1;

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    shared.users -= 1;
    if (shared.users > 0) return;
    byWorkspace.delete(workspaceId);
    shared.close();
  };
}
