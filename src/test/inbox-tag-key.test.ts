import { describe, it, expect } from "vitest";
import { conversationTags, matchesTagFilter } from "@/lib/inbox/conversationTags";
describe("etiquetas sem duplicados", () => {
  it("ignora maiúsculas e acentos", () => {
    expect(conversationTags({ user_tags: ["Ação", "acao", "ACÇÃO"] })).toEqual(["ação", "acção"]);
    expect(matchesTagFilter(["ação"], ["Acao"])).toBe(true);
  });
});
