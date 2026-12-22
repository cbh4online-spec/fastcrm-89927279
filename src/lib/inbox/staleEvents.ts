const SLA_BREACH_MS = 24 * 60 * 60 * 1000; // 24 h
const STALE_MS = 48 * 60 * 60 * 1000; // 48 h

interface WaitingConversation {
  id: string;
  channel: string;
  lead_id: string | null;
  last_message_at: string | null;
  last_message_direction?: string | null | undefined;
}

export interface StaleEvent {
  /** Um evento por conversa, tipo e dia. */
  key: string;
  type: "CONVERSATION.STALE" | "CONVERSATION.SLA_BREACHED";
  conversationId: string;
  payload: { hours_waiting: number; channel: string; lead_id: string | null };
}

/** Conversas à espera de resposta há mais de 24 h, sem as que já foram registadas hoje. */
export function staleEventsToSend(
  conversations: WaitingConversation[],
  alreadySent: ReadonlySet<string>,
  now: Date,
): StaleEvent[] {
  const day = now.toISOString().slice(0, 10);
  const events: StaleEvent[] = [];
  for (const conv of conversations) {
    if (!conv.last_message_at || conv.last_message_direction !== "inbound")
      continue;
    const age = now.getTime() - new Date(conv.last_message_at).getTime();
    if (age <= SLA_BREACH_MS) continue;
    const type =
      age > STALE_MS ? "CONVERSATION.STALE" : "CONVERSATION.SLA_BREACHED";
    const key = `${type.toLowerCase()}-${conv.id}-${day}`;
    if (alreadySent.has(key)) continue;
    events.push({
      key,
      type,
      conversationId: conv.id,
      payload: {
        hours_waiting: Math.round(age / 3_600_000),
        channel: conv.channel,
        lead_id: conv.lead_id,
      },
    });
  }
  return events;
}

const storageKey = (workspaceId: string) => `inbox-stale-events:${workspaceId}`;

/** Chaves já registadas hoje neste browser. As de dias anteriores são esquecidas. */
export function readSentStaleKeys(workspaceId: string, now: Date): Set<string> {
  try {
    const stored = JSON.parse(
      localStorage.getItem(storageKey(workspaceId)) ?? "null",
    ) as { day: string; keys: string[] } | null;
    return stored?.day === now.toISOString().slice(0, 10)
      ? new Set(stored.keys)
      : new Set();
  } catch {
    return new Set();
  }
}

export function writeSentStaleKeys(
  workspaceId: string,
  keys: ReadonlySet<string>,
  now: Date,
): void {
  try {
    localStorage.setItem(
      storageKey(workspaceId),
      JSON.stringify({ day: now.toISOString().slice(0, 10), keys: [...keys] }),
    );
  } catch {
    // Sem armazenamento, o servidor continua a ignorar repetidos pela mesma chave.
  }
}
