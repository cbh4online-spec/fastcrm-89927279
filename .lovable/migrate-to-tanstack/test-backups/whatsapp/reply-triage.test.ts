import { describe, it, expect } from "vitest";
import { classifyReply, waitingLabel } from "@/lib/whatsapp/replyTriage";

describe("triagem das respostas WhatsApp", () => {
  it.each([
    ["Agradeço que retirem o meu número da vossa base de dados e não me voltem a contactar", "optout"],
    ["Olá! Seja muito bem-vinda ao CM Glow Studio. Em breve responderei à sua mensagem.", "auto_reply"],
    ["Olá Obrigada pelo seu contato.Responderemos assim que possível", "auto_reply"],
    ["Não estou interessada neste momento. Obrigada", "not_interested"],
    ["Obrigada mas já tenho", "not_interested"],
    ["Boa tarde Jorge, talvez no futuro.", "not_interested"],
    ["Olá Jorge nessa hora não dá\nAinda estou a trabalhar", "wants_time"],
    ["Depois das 20h", "wants_time"],
    ["Este sábado não tenho disponibilidade", "wants_time"],
    ["Sim", "positive"],
    ["Claro que podes enviar.", "positive"],
    ["Ola boa tarde. Sim pode", "positive"],
    ["Boa tarde", "other"],
    ["Quanto custa?", "question"],
    ["", "other"],
  ])("%s → %s", (text, kind) => {
    expect(classifyReply(text)).toBe(kind);
  });

  it("descreve o tempo de espera", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    expect(waitingLabel("2026-12-10T11:48:00Z", now)).toBe("há 12 min");
    expect(waitingLabel("2026-12-10T09:00:00Z", now)).toBe("há 3 h");
    expect(waitingLabel("2026-12-07T12:00:00Z", now)).toBe("há 3 dias");
    expect(waitingLabel(null, now)).toBe("");
  });
});
