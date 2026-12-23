import { describe, it, expect } from "vitest";
import { collectTagOptions, conversationTags, matchesTagFilter, mergeTags } from "./conversationTags";

describe("etiquetas da conversa", () => {
  it("limpa, põe em minúsculas e não repete", () => {
    expect(conversationTags({ user_tags: [" Orçamento ", "orçamento", "", null, "Urgente"] })).toEqual(["orçamento", "urgente"]);
    expect(conversationTags({ user_tags: null })).toEqual([]);
    expect(conversationTags(null)).toEqual([]);
  });

  it("junta etiquetas novas sem repetir as existentes", () => {
    expect(mergeTags(["orçamento"], ["Urgente", "orçamento"])).toEqual(["orçamento", "urgente"]);
  });

  it("lista as etiquetas em uso, das mais usadas para as menos usadas", () => {
    const options = collectTagOptions([
      { user_tags: ["urgente", "orçamento"] },
      { user_tags: ["orçamento"] },
      { user_tags: null },
    ]);
    expect(options).toEqual([
      { tag: "orçamento", count: 2 },
      { tag: "urgente", count: 1 },
    ]);
  });

  it("filtra por qualquer uma das etiquetas escolhidas", () => {
    expect(matchesTagFilter(["orçamento"], [])).toBe(true);
    expect(matchesTagFilter(["orçamento"], ["Orçamento", "urgente"])).toBe(true);
    expect(matchesTagFilter(["orçamento"], ["urgente"])).toBe(false);
    expect(matchesTagFilter([], ["urgente"])).toBe(false);
  });
});
