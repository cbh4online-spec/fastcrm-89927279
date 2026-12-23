import { describe, it, expect } from "vitest";
import {
  classifyReply,
  demoConfirmationText,
  demoSlotLabel,
  waitingLabel,
} from "@/lib/whatsapp/replyTriage";

describe("triagem das respostas WhatsApp", () => {
  it.each([
    [
      "Agradeço que retirem o meu número da vossa base de dados e não me voltem a contactar",
      "optout",
    ],
    [
      "Olá! Seja muito bem-vinda ao CM Glow Studio. Em breve responderei à sua mensagem.",
      "auto_reply",
    ],
    [
      "Olá Obrigada pelo seu contato.Responderemos assim que possível",
      "auto_reply",
    ],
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

  it("escreve a hora da demonstração em hora de Lisboa", () => {
    expect(demoSlotLabel("2026-12-14T10:45:00Z")).toBe(
      "segunda-feira, 14 de dezembro, às 10h45",
    );
    // No verão, Lisboa está uma hora à frente de UTC.
    expect(demoSlotLabel("2026-07-14T20:15:00Z")).toBe(
      "terça-feira, 14 de julho, às 21h15",
    );
    expect(demoSlotLabel("sem data")).toBe("");
  });

  it("redige a confirmação com o primeiro nome, quando é um nome", () => {
    expect(demoConfirmationText("Rosário Dias", "2026-12-14T21:15:00Z")).toBe(
      "Olá Rosário, fica confirmada a nossa demonstração: segunda-feira, 14 de dezembro, às 21h15, 30 minutos por videochamada. Se precisar de mudar a hora, responda a esta mensagem.",
    );
    expect(
      demoConfirmationText("+351912345678", "2026-12-14T21:15:00Z").startsWith(
        "Fica confirmada",
      ),
    ).toBe(true);
  });
});
