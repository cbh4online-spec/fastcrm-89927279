import { describe, expect, it } from "vitest";
import { contactPauseKindFromTags } from "@/lib/leads/contactPause";

describe("pausa de contacto por etiqueta", () => {
  it("«não tem interesse» ativa a pausa normal", () => {
    expect(contactPauseKindFromTags(["Não tem interesse"])).toBe("soft");
  });
  it("«sem interesse» ativa a pausa normal", () => {
    expect(contactPauseKindFromTags(["sem  interesse"])).toBe("soft");
  });
  it("«não contactar» é bloqueio total e prevalece", () => {
    expect(contactPauseKindFromTags(["não tem interesse", "NAO CONTACTAR"])).toBe("hard");
  });
  it("outras etiquetas não ativam pausa", () => {
    expect(contactPauseKindFromTags(["interesse alisamento"])).toBeNull();
  });
});
