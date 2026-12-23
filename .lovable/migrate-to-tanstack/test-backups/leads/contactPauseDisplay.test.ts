import { describe, it, expect } from "vitest";
import { contactPauseState, contactPauseLiftedNote, isContactPaused, contactPauseTitle } from "@/lib/leads/contactPauseDisplay";

describe("contactPauseDisplay", () => {
  it("lead sem pausa não mostra nada", () => {
    expect(contactPauseState({ contact_paused: false })).toBe("none");
    expect(isContactPaused({ contact_paused: false })).toBe(false);
  });
  it("«não tem interesse» = pausa com texto pedido", () => {
    const s = contactPauseState({ contact_paused: true, contact_pause_hard: false });
    expect(s).toBe("soft");
    expect(contactPauseTitle(s)).toBe("Sem interesse. Não contactar até a pessoa escrever.");
  });
  it("«não contactar» = bloqueio total", () => {
    expect(contactPauseState({ contact_paused: true, contact_pause_hard: true })).toBe("hard");
  });
  it("pausa levantada mostra a nota com a data", () => {
    expect(contactPauseLiftedNote({ contact_paused: false, contact_pause_lifted_at: "2026-12-14T10:00:00Z" }))
      .toBe("Voltou a escrever a 14/12/2026. Pausa levantada.");
  });
});
