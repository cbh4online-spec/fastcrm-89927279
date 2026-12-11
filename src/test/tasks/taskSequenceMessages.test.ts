import { describe, expect, it } from "vitest";
import { insertSequenceVariable, isSequenceAutomaticHourValid, isSequenceStepInvalid, nextSequenceExampleSchedule, renderSequenceMessage, sequenceDisplayState, sequenceDraftSchema, sequenceStepHasNoMessage, unknownSequenceVariables } from "@/lib/tasks/taskSequenceEditor";

const manual = { channel: "email", send_mode: "manual" };
const step = { ...manual, key: "1", title_template: "Enviar mensagem", description_template: "", delay_days: 0, due_time: "18:00", priority: "medium", message_subject: "Assunto", message_body: "Olá" };
describe("Estados calculados das sequências", () => {
  it("uma coluna ativa prevalece mesmo com mensagem automática inválida", () => expect(sequenceDisplayState({ is_active: true }, [{ channel: "email", send_mode: "automatic" }])).toBe("ativas"));
  it("um estado nulo e zero passos são rascunho", () => expect(sequenceDisplayState({ is_active: null }, [])).toBe("rascunhos"));
  it("um passo automático de email sem assunto torna a inativa rascunho", () => expect(sequenceDisplayState({ is_active: false }, [{ channel: "email", send_mode: "automatic", message_body: "Olá" }])).toBe("rascunhos"));
  it("uma sequência manual válida é inativa mesmo sem mensagem", () => expect(sequenceDisplayState({ is_active: false }, [manual])).toBe("inativas"));
  it("WhatsApp automático exige modelo e idioma", () => {
    expect(isSequenceStepInvalid({ channel: "whatsapp", send_mode: "automatic", whatsapp_template_name: "modelo" })).toBe(true);
    expect(isSequenceStepInvalid({ channel: "whatsapp", send_mode: "automatic", whatsapp_template_name: "modelo", whatsapp_template_language: "pt_PT" })).toBe(false);
  });
  it("WhatsApp automático sem modelo basta ter texto (ligações sem modelos, como o Z-API)", () => {
    expect(isSequenceStepInvalid({ channel: "whatsapp", send_mode: "automatic", message_body: "Olá" })).toBe(false);
    expect(isSequenceStepInvalid({ channel: "whatsapp", send_mode: "automatic", message_body: " " })).toBe(true);
    expect(sequenceStepHasNoMessage({ channel: "whatsapp", send_mode: "automatic", message_body: "Olá" })).toBe(false);
    expect(sequenceStepHasNoMessage({ channel: "whatsapp", send_mode: "automatic" })).toBe(true);
    const whatsapp = { ...step, channel: "whatsapp", send_mode: "automatic", message_subject: "" };
    expect(sequenceDraftSchema.safeParse({ name: "Sequência", description: "", steps: [whatsapp] }).success).toBe(true);
    expect(sequenceDraftSchema.safeParse({ name: "Sequência", description: "", steps: [{ ...whatsapp, message_body: "" }] }).success).toBe(false);
    expect(sequenceDraftSchema.safeParse({ name: "Sequência", description: "", steps: [{ ...whatsapp, message_body: "", whatsapp_template_name: "modelo", whatsapp_template_language: "pt_PT" }] }).success).toBe(true);
    expect(sequenceDraftSchema.safeParse({ name: "Sequência", description: "", steps: [{ ...whatsapp, whatsapp_template_name: "modelo", whatsapp_template_language: "" }] }).success).toBe(false);
  });
  it("mensagem manual vazia conta como sem mensagem, sem invalidar o passo", () => { expect(sequenceStepHasNoMessage(manual)).toBe(true); expect(isSequenceStepInvalid(manual)).toBe(false); });
  it("um email automático sem corpo não pode ser gravado", () => expect(sequenceDraftSchema.safeParse({ name: "Sequência", description: "", steps: [{ ...step, send_mode: "automatic", message_body: "" }] }).success).toBe(false));
  it("uma chamada não aceita modo automático", () => expect(sequenceDraftSchema.safeParse({ name: "Sequência", description: "", steps: [{ ...step, channel: "call", send_mode: "automatic" }] }).success).toBe(false));
});
describe("Variáveis e exemplos", () => {
  it("insere primeiro_nome no cursor sem perder o sufixo", () => expect(insertSequenceVariable("Olá !", "primeiro_nome", 4)).toEqual({ text: "Olá {{primeiro_nome}}!", cursor: 21 }));
  it("substitui a seleção pelo nome completo", () => expect(insertSequenceVariable("Olá João!", "nome", 4, 8).text).toBe("Olá {{nome}}!"));
  it("substitui nomes literais com caracteres de substituição", () => expect(renderSequenceMessage("{{primeiro_nome}} / {{nome}}", "Ana $& Silva", "")).toBe("Ana / Ana $& Silva"));
  it("assinala dados em falta", () => expect(renderSequenceMessage("{{primeiro_nome}} {{nome}}", null, "")).toBe("[primeiro nome em falta] [nome em falta]"));
  it("identifica variáveis desconhecidas sem repetir as conhecidas", () => expect(unknownSequenceVariables("{{nome}} {{fora}} {{fora}} {{horario_proposto}}")).toEqual(["fora"]));
  it("o exemplo de domingo aponta para segunda às 15h00", () => expect(nextSequenceExampleSchedule(new Date("2026-12-06T09:53:00Z"))).toBe("segunda-feira, 07/12/2026, às 15h00"));
  it("salta o fim de semana em Lisboa e ignora o fuso do browser", () => expect(nextSequenceExampleSchedule(new Date("2026-07-17T23:30:00Z"))).toBe("segunda-feira, 20/07/2026, às 15h00"));
});
describe("Janela automática", () => {
  it("08h00 é aceite na janela 08h00–22h00", () => expect(isSequenceAutomaticHourValid("08:00")).toBe(true));
  it("23h00 não pode ser gravada", () => expect(isSequenceAutomaticHourValid("23:00")).toBe(false));
  it("22h00 já está fora da janela semiaberta", () => expect(isSequenceAutomaticHourValid("22:00")).toBe(false));
  it("usa os horários configurados, não apenas os valores por omissão", () => { expect(isSequenceAutomaticHourValid("08:00", "10:00", "17:00")).toBe(false); expect(isSequenceAutomaticHourValid("15:00", "10:00", "17:00")).toBe(true); });
});