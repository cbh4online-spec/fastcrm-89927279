import { describe, it, expect } from "vitest";
import { matchesConversationKind, groupDisplayName, groupMessageSender } from "@/lib/inbox/conversationKind";

const group = { channel_metadata: { is_group: true, group_name: "Salões de Sucesso" } };
const dm = { channel_metadata: { source: "zapi" } };

describe("conversation kind filter", () => {
  it("Todas mostra ambos", () => {
    expect(matchesConversationKind(group, "all") && matchesConversationKind(dm, "all")).toBe(true);
  });
  it("Só grupos exclui privadas", () => {
    expect(matchesConversationKind(group, "groups")).toBe(true);
    expect(matchesConversationKind(dm, "groups")).toBe(false);
  });
  it("Só privadas exclui grupos", () => {
    expect(matchesConversationKind(dm, "private")).toBe(true);
    expect(matchesConversationKind(group, "private")).toBe(false);
  });
  it("nome do grupo e remetente (nome, senão telefone)", () => {
    expect(groupDisplayName(group)).toBe("Salões de Sucesso");
    expect(groupDisplayName(dm)).toBeNull();
    expect(groupMessageSender({ participant_name: "Ana", participant_phone: "351925" })).toBe("Ana");
    expect(groupMessageSender({ participant_phone: "351925" })).toBe("+351925");
  });
});
