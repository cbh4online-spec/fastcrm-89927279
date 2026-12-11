import { afterEach, describe, expect, it, vi } from "vitest";
import { clearPendingTemplate, getPendingTemplate, setPendingTemplate, subscribePendingTemplate } from "./pendingTemplate";

afterEach(() => clearPendingTemplate());

describe("modelo à espera de conversa", () => {
  it("guarda um modelo de cada vez e esquece-o ao limpar", () => {
    expect(getPendingTemplate()).toBeNull();
    setPendingTemplate("a");
    setPendingTemplate("b");
    expect(getPendingTemplate()).toBe("b");
    clearPendingTemplate();
    expect(getPendingTemplate()).toBeNull();
  });

  it("avisa quem está a ouvir e deixa de avisar depois de cancelar a subscrição", () => {
    const listener = vi.fn();
    const stop = subscribePendingTemplate(listener);
    setPendingTemplate("a");
    clearPendingTemplate();
    clearPendingTemplate(); // já vazio: não avisa outra vez
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
    setPendingTemplate("c");
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
