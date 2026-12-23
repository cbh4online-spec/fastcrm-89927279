import { describe, expect, it } from "vitest";
import { latestInboundByConversation, metaChannelStatus, metaReplyWindow, metaReplyWindowLabel } from "./metaReplyWindow";

const now = new Date("2026-12-18T19:00:00Z");

describe("metaReplyWindow", () => {
  it("is open within 24 hours of the last inbound message", () => {
    expect(metaReplyWindow("2026-12-18T09:00:00Z", now)).toEqual({ open: true, hoursLeft: 14 });
    expect(metaReplyWindow("2026-12-17T19:30:00Z", now)).toEqual({ open: true, hoursLeft: 0 });
  });

  it("closes at exactly 24 hours and later", () => {
    expect(metaReplyWindow("2026-12-17T19:00:00Z", now)).toEqual({ open: false, reason: "expired" });
    expect(metaReplyWindow("2026-12-01T10:00:00Z", now)).toEqual({ open: false, reason: "expired" });
  });

  it("treats missing or invalid dates as no inbound message", () => {
    expect(metaReplyWindow(null, now)).toEqual({ open: false, reason: "no_inbound" });
    expect(metaReplyWindow("ontem", now)).toEqual({ open: false, reason: "no_inbound" });
  });

  it("counts a slightly future timestamp as just received", () => {
    expect(metaReplyWindow("2026-12-18T19:05:00Z", now)).toEqual({ open: true, hoursLeft: 24 });
  });

  it("labels each state in Portuguese", () => {
    expect(metaReplyWindowLabel({ open: true, hoursLeft: 0 })).toBe("Responder em menos de 1 h");
    expect(metaReplyWindowLabel({ open: true, hoursLeft: 5 })).toBe("Responder nas próximas 5 h");
    expect(metaReplyWindowLabel({ open: false, reason: "expired" })).toMatch(/24 h/);
  });
});

describe("latestInboundByConversation", () => {
  it("keeps the most recent inbound per conversation", () => {
    const map = latestInboundByConversation([
      { conversation_id: "a", sent_at: "2026-12-18T10:00:00Z" },
      { conversation_id: "a", sent_at: "2026-12-18T12:00:00Z" },
      { conversation_id: "b", sent_at: null },
      { conversation_id: "b", sent_at: "2026-12-17T08:00:00Z" },
    ]);
    expect(map.get("a")).toBe("2026-12-18T12:00:00Z");
    expect(map.get("b")).toBe("2026-12-17T08:00:00Z");
  });
});

describe("metaChannelStatus", () => {
  it("needs an active page with messaging for Messenger, and an Instagram account for Instagram", () => {
    expect(metaChannelStatus(undefined)).toEqual({ messenger: false, instagram: false });
    expect(metaChannelStatus([{ is_active: true, messaging_enabled: false, instagram_username: "x" }])).toEqual({ messenger: false, instagram: false });
    expect(metaChannelStatus([{ is_active: true, messaging_enabled: true }])).toEqual({ messenger: true, instagram: false });
    expect(metaChannelStatus([{ is_active: true, messaging_enabled: true, instagram_username: "mymia_world" }])).toEqual({ messenger: true, instagram: true });
    expect(metaChannelStatus([{ is_active: false, messaging_enabled: true, instagram_username: "x" }])).toEqual({ messenger: false, instagram: false });
  });

  it("accepts the older direct Instagram connection", () => {
    expect(metaChannelStatus([], true)).toEqual({ messenger: false, instagram: true });
  });
});
