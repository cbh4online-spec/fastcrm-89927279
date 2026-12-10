import { describe, expect, it } from "vitest";
import { replyDraftKey, toReplyDraft } from "@/lib/autopilot/replyDrafts";

describe("rascunhos do Auto-Pilot no browser", () => {
  it("só mostra rascunhos pendentes com texto; no máximo 2 alternativas", () => {
    const base = { id: "d1", workspace_id: "w", channel: "whatsapp", source: "autopilot", conversation_id: "c", group_id: null, body: "Olá", created_at: "" };
    expect(toReplyDraft({ ...base, status: "pending", alternatives: ["a", "", 3, "b", "c"] })?.alternatives).toEqual(["a", "b"]);
    expect(toReplyDraft({ ...base, status: "used", alternatives: [] })).toBeNull();
    expect(toReplyDraft({ ...base, status: "pending", body: "  ", alternatives: [] })).toBeNull();
    expect(toReplyDraft(null)).toBeNull();
  });

  it("chaves separadas para conversa e grupo", () => {
    expect(replyDraftKey({ conversationId: "x" })).toEqual(["ai-reply-draft", "c:x"]);
    expect(replyDraftKey({ groupId: "x" })).toEqual(["ai-reply-draft", "g:x"]);
  });
});
