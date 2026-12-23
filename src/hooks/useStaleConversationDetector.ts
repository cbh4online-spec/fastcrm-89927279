import { useEffect, useRef } from "react";
import { useConversations } from "./useConversations";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  readSentStaleKeys,
  staleEventsToSend,
  writeSentStaleKeys,
} from "@/lib/inbox/staleEvents";
import { emitKernelEvent } from "@/lib/kernelEmitter";

/** Espera antes de registar, para não disputar a rede com a abertura da Caixa de entrada. */
const START_DELAY_MS = 8000;
/** Pedidos em simultâneo. */
const PARALLEL = 2;

/** Regista no kernel, uma vez por dia, as conversas que esperam resposta há mais de 24 h. */
export function useStaleConversationDetector() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const { data: conversations } = useConversations({ status: "open" });
  const latest = useRef(conversations);
  latest.current = conversations;
  const ready = !!conversations?.length;

  useEffect(() => {
    if (!ready || !workspaceId) return;
    let cancelled = false;

    const run = async () => {
      const now = new Date();
      const sent = readSentStaleKeys(workspaceId, now);
      const queue = staleEventsToSend(latest.current ?? [], sent, now);
      const worker = async () => {
        for (
          let event = queue.shift();
          event && !cancelled;
          event = queue.shift()
        ) {
          const accepted = await emitKernelEvent({
            workspace_id: workspaceId,
            type: event.type,
            entity_kind: "conversation",
            entity_id: event.conversationId,
            payload: event.payload,
            source_module: "comm-inbox",
            idempotency_key: event.key,
          });
          if (!accepted) continue;
          sent.add(event.key);
          writeSentStaleKeys(workspaceId, sent, now);
        }
      };
      await Promise.all(Array.from({ length: PARALLEL }, worker));
    };

    const timer = window.setTimeout(() => void run(), START_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ready, workspaceId]);
}
