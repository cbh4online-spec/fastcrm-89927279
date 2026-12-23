import { describe, it, expect } from "vitest";
import { canRunLetterHotkey, isTypingTarget, nextConversationId } from "./hotkeyGuard";
import { appendToDraft, getDraft, onComposerInsert, requestComposerInsert, setDraft } from "./composerBridge";
import { bookingPageUrl } from "@/lib/scheduling/bookingUrl";

const focus = (activeTag: string | null, extra: Partial<{ activeIsEditable: boolean; overlayOpen: boolean }> = {}) => ({
  activeTag,
  activeIsEditable: false,
  overlayOpen: false,
  ...extra,
});

describe("atalhos de uma letra da Caixa de Entrada", () => {
  it("atuam só com o foco fora de qualquer controlo", () => {
    expect(canRunLetterHotkey(focus("body"))).toBe(true);
    expect(canRunLetterHotkey(focus(null))).toBe(true);
    expect(canRunLetterHotkey(focus("button"))).toBe(false);
    expect(canRunLetterHotkey(focus("textarea"))).toBe(false);
    expect(canRunLetterHotkey(focus("div", { activeIsEditable: true }))).toBe(false);
  });

  it("ficam desligados com um diálogo ou menu aberto", () => {
    expect(canRunLetterHotkey(focus("body", { overlayOpen: true }))).toBe(false);
  });

  it("reconhecem campos de escrita", () => {
    expect(isTypingTarget(focus("input"))).toBe(true);
    expect(isTypingTarget(focus("body"))).toBe(false);
  });

  it("J/K não saltam para a primeira conversa quando nada está selecionado", () => {
    const ids = ["a", "b", "c"];
    expect(nextConversationId(ids, null, 1)).toBeNull();
    expect(nextConversationId(ids, "x", 1)).toBeNull();
    expect(nextConversationId(ids, "a", 1)).toBe("b");
    expect(nextConversationId(ids, "b", -1)).toBe("a");
    expect(nextConversationId(ids, "c", 1)).toBeNull();
    expect(nextConversationId(ids, "a", -1)).toBeNull();
  });
});

describe("caixa de texto por conversa", () => {
  it("guarda o rascunho de cada conversa em separado", () => {
    setDraft("conv-a", "olá Ana");
    setDraft("conv-b", "olá Bruno");
    expect(getDraft("conv-a")).toBe("olá Ana");
    expect(getDraft("conv-b")).toBe("olá Bruno");
    setDraft("conv-a", "");
    expect(getDraft("conv-a")).toBe("");
    expect(getDraft("conv-b")).toBe("olá Bruno");
  });

  it("entrega o texto do painel só à conversa aberta", () => {
    const received: string[] = [];
    const stop = onComposerInsert("conv-a", (t) => received.push(t));
    expect(requestComposerInsert("conv-b", "resposta")).toBe(false);
    expect(requestComposerInsert("conv-a", "resposta")).toBe(true);
    expect(received).toEqual(["resposta"]);
    stop();
    expect(requestComposerInsert("conv-a", "outra")).toBe(false);
    expect(requestComposerInsert(null, "outra")).toBe(false);
  });

  it("junta o link ao texto já escrito", () => {
    expect(appendToDraft("", "https://x.pt/book/a")).toBe("https://x.pt/book/a");
    expect(appendToDraft("Pode marcar aqui:  ", "https://x.pt/book/a")).toBe("Pode marcar aqui:\nhttps://x.pt/book/a");
  });
});

describe("link de agendamento", () => {
  it("usa o endereço público da página", () => {
    expect(bookingPageUrl("https://fastcrm.metodopare.ai/", "simples", "consulta")).toBe(
      "https://fastcrm.metodopare.ai/simples/book/consulta",
    );
    expect(bookingPageUrl("https://fastcrm.metodopare.ai", null, "consulta")).toBe(
      "https://fastcrm.metodopare.ai/workspace/book/consulta",
    );
  });
});
