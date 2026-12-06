import { describe, expect, it } from "vitest";
import { sequenceDraftSchema, sequenceDuration, sequencePreview, SEQUENCE_TIME_OPTIONS, type SequenceStepDraft } from "@/lib/tasks/taskSequenceEditor";

const steps: SequenceStepDraft[] = [0, 3, 4, 7].map((delay_days, index) => ({ key: String(index), channel: "call", title_template: "Ligar a {{nome}}", description_template: "", delay_days, due_time: "18:00", priority: "medium" }));
describe("Calendário das sequências de tarefas", () => {
  it("soma 14 dias excluindo o intervalo do primeiro passo", () => {
    expect(sequenceDuration([{ ...steps[0], delay_days: 9 }, ...steps.slice(1)])).toBe(14);
  });
  it("produz os quatro dias pedidos sem saltar fins de semana", () => {
    expect(sequencePreview(steps, "2026-12-05").map((row) => row.ymd)).toEqual(["2026-12-05", "2026-12-08", "2026-12-12", "2026-12-19"]);
  });
  it("mantém os intervalos após mover o terceiro passo para cima", () => {
    expect(sequencePreview([steps[0], steps[2], steps[1], steps[3]], "2026-12-05").map((r) => r.ymd)).toEqual(["2026-12-05", "2026-12-09", "2026-12-12", "2026-12-19"]);
  });
  it("usa dias de calendário na mudança da hora de Lisboa", () => {
    expect(sequencePreview([steps[0], { ...steps[1], delay_days: 1 }], "2026-03-28").map((r) => r.ymd)).toEqual(["2026-03-28", "2026-03-29"]);
  });
  it("substitui o nome sem interpretar caracteres de substituição", () => {
    expect(sequencePreview([{ ...steps[0], title_template: " {{ nome }} " }], "2026-12-05", "Ana $&")[0].title).toBe("Ana $&");
  });
});
describe("Validação do editor de sequências", () => {
  const draft = { name: "Teste", description: "", steps };
  it("aceita nome até 80 caracteres e rejeita 81", () => {
    expect(sequenceDraftSchema.safeParse({ ...draft, name: "a".repeat(80) }).success).toBe(true);
    expect(sequenceDraftSchema.safeParse({ ...draft, name: "a".repeat(81) }).success).toBe(false);
  });
  it("rejeita nomes vazios", () => { expect(sequenceDraftSchema.safeParse({ ...draft, name: " " }).success).toBe(false); });
  it("permite guardar um rascunho sem passos", () => { expect(sequenceDraftSchema.safeParse({ ...draft, steps: [] }).success).toBe(true); });
  it("rejeita títulos vazios", () => { expect(sequenceDraftSchema.safeParse({ ...draft, steps: [{ ...steps[0], title_template: " " }] }).success).toBe(false); });
  it("permite horas de 08:00 a 22:00 em intervalos de 15 minutos", () => {
    expect(SEQUENCE_TIME_OPTIONS).toHaveLength(57);
    for (const time of ["08:00", "09:30", "22:00"]) expect(sequenceDraftSchema.safeParse({ ...draft, steps: [{ ...steps[0], due_time: time }] }).success).toBe(true);
    for (const time of ["07:00", "23:00", "09:31"]) expect(sequenceDraftSchema.safeParse({ ...draft, steps: [{ ...steps[0], due_time: time }] }).success).toBe(false);
  });
  it("aceita apenas intervalos inteiros não negativos", () => {
    for (const days of [-1, 0.5, NaN]) expect(sequenceDraftSchema.safeParse({ ...draft, steps: [{ ...steps[0], delay_days: days }] }).success).toBe(false);
    expect(sequenceDraftSchema.safeParse({ ...draft, steps: [{ ...steps[0], delay_days: 0 }] }).success).toBe(true);
  });
  it("preserva as horas e prioridades dos quatro passos pedidos", () => {
    const configured = steps.map((step, index) => ({ ...step, due_time: ["09:30", "10:00", "09:00", "10:00"][index], priority: index < 2 ? "high" as const : "medium" as const }));
    const parsed = sequenceDraftSchema.parse({ ...draft, steps: configured });
    expect(parsed.steps.map((step) => step.priority)).toEqual(["high", "high", "medium", "medium"]);
    expect(sequencePreview(configured, "2026-12-05").map((row) => row.time)).toEqual(["09:30", "10:00", "09:00", "10:00"]);
  });
});