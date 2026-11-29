import { describe, expect, it } from "bun:test";
import { dueLabel, followUpFor, outcomeEffects } from "@/lib/leads/nextStep";

const now = new Date(2026, 10, 29, 22, 0, 0); // 29/11/2026 22:00 (hora local)

describe("outcomeEffects", () => {
  it("lead nova contactada passa a Em progresso", () => {
    expect(outcomeEffects("no_answer", "new")).toEqual({ newStatus: "in_progress", followUp: "retry" });
    expect(outcomeEffects("call_back", "new")).toEqual({ newStatus: "in_progress", followUp: "call" });
    expect(outcomeEffects("answered", "new")).toEqual({ newStatus: "in_progress", followUp: null });
  });
  it("não mexe no estado de quem já está em progresso", () => {
    expect(outcomeEffects("no_answer", "in_progress").newStatus).toBeNull();
  });
  it("sem interesse fecha a lead", () => {
    expect(outcomeEffects("not_interested", "in_progress")).toEqual({ newStatus: "completed", followUp: null });
  });
});

describe("followUpFor", () => {
  it("não atendeu → nova tentativa daqui a 2 h", () => {
    const f = followUpFor("retry", "Anilta", now);
    expect(f.title).toBe("Voltar a tentar contacto: Anilta");
    expect(f.dueAt.getTime() - now.getTime()).toBe(2 * 3_600_000);
  });
  it("voltar a ligar → amanhã às 10:00", () => {
    const f = followUpFor("call", "Anilta", now);
    expect(f.dueAt.getDate()).toBe(30);
    expect(f.dueAt.getHours()).toBe(10);
  });
});

describe("dueLabel", () => {
  it("prazo hoje no futuro", () => {
    const due = new Date(2026, 10, 29, 22, 40).toISOString();
    expect(dueLabel(due, now)).toEqual({ text: "até hoje às 22:40 · faltam 40 min", overdue: false });
  });
  it("prazo ultrapassado", () => {
    const due = new Date(2026, 10, 29, 19, 30).toISOString();
    const r = dueLabel(due, now)!;
    expect(r.overdue).toBe(true);
    expect(r.text).toContain("atrasada há 2 h");
  });
  it("sem prazo", () => {
    expect(dueLabel(null, now)).toBeNull();
  });
});
