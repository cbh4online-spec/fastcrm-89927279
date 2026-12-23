import { beforeEach, describe, expect, it } from "vitest";
import {
  readSentStaleKeys,
  staleEventsToSend,
  writeSentStaleKeys,
} from "./staleEvents";

const now = new Date("2026-12-22T12:00:00Z");
const conv = (id: string, hoursAgo: number, direction = "inbound") => ({
  id,
  channel: "whatsapp",
  lead_id: null,
  last_message_at: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
  last_message_direction: direction,
});

describe("staleEventsToSend", () => {
  it("escolhe só quem espera resposta há mais de 24 h", () => {
    const events = staleEventsToSend(
      [conv("a", 5), conv("b", 30), conv("c", 60), conv("d", 60, "outbound")],
      new Set(),
      now,
    );
    expect(events.map((e) => [e.conversationId, e.type])).toEqual([
      ["b", "CONVERSATION.SLA_BREACHED"],
      ["c", "CONVERSATION.STALE"],
    ]);
    expect(events[0]!.payload.hours_waiting).toBe(30);
    expect(events[1]!.key).toBe("conversation.stale-c-2026-12-22");
  });

  it("não repete as já registadas hoje", () => {
    const sent = new Set(["conversation.stale-c-2026-12-22"]);
    expect(staleEventsToSend([conv("c", 60)], sent, now)).toEqual([]);
  });
});

describe("chaves guardadas", () => {
  beforeEach(() => localStorage.clear());

  it("valem só para o próprio dia e workspace", () => {
    writeSentStaleKeys("ws", new Set(["k"]), now);
    expect(readSentStaleKeys("ws", now)).toEqual(new Set(["k"]));
    expect(readSentStaleKeys("outro", now).size).toBe(0);
    expect(readSentStaleKeys("ws", new Date("2026-12-23T12:00:00Z")).size).toBe(
      0,
    );
  });
});
