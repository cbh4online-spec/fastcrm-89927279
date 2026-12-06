import { describe, expect, it } from "vitest";
import { dueLabel, followUpAt, roundUpToMinutes, followUpFor, outcomeEffects, toDateTimeLocalValue, whenOptions } from "@/lib/leads/nextStep";

const now = new Date(2026, 10, 29, 22, 0, 0); // 29/11/2026 22:00 (hora local)

describe("outcomeEffects", () => {
  it("lead nova contactada passa a Em progresso", () => {
    expect(outcomeEffects("no_answer", "new")).toEqual({ newStatus: "in_progress", followUp: null, askWhen: "retry" });
    expect(outcomeEffects("call_back", "new")).toEqual({ newStatus: "in_progress", followUp: null, askWhen: "call" });
    expect(outcomeEffects("answered", "new")).toEqual({ newStatus: "in_progress", followUp: null, askWhen: null });
  });
  it("não mexe no estado de quem já está em progresso", () => {
    expect(outcomeEffects("no_answer", "in_progress").newStatus).toBeNull();
  });
  it("sem interesse fecha a lead", () => {
    expect(outcomeEffects("not_interested", "in_progress")).toEqual({ newStatus: "completed", followUp: null, askWhen: null });
  });
  it("«Não atendeu» e «Voltar a ligar» não criam tarefa sem o vendedor escolher a hora", () => {
    expect(outcomeEffects("no_answer", "in_progress").followUp).toBeNull();
    expect(outcomeEffects("call_back", "in_progress").followUp).toBeNull();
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

describe("whenOptions", () => {
  it("à noite não sugere «Hoje às 18:00»", () => {
    expect(whenOptions(now).map((o) => o.id)).toEqual(["2h", "tomorrow10", "in2days10"]);
  });
  it("de manhã sugere também hoje às 18:00", () => {
    const morning = new Date(2026, 10, 29, 9, 15);
    const opts = whenOptions(morning);
    expect(opts.map((o) => o.id)).toEqual(["2h", "today18", "tomorrow10", "in2days10"]);
    expect(opts[1].at.getHours()).toBe(18);
    expect(opts[2].at.getDate()).toBe(30);
  });
});

describe("followUpAt", () => {
  it("usa a data escolhida pelo vendedor", () => {
    const at = new Date(2026, 11, 4, 15, 30);
    expect(followUpAt("retry", "Anilta", at)).toEqual({ title: "Voltar a tentar contacto: Anilta", dueAt: at });
  });
  it("formata para o campo de data e hora", () => {
    expect(toDateTimeLocalValue(new Date(2026, 11, 4, 9, 5))).toBe("2026-12-04T09:05");
  });
});

describe("roundUpToMinutes", () => {
  it("arredonda para o próximo múltiplo de 5 min com segundos a zero", () => {
    const r = roundUpToMinutes(new Date(2026, 11, 4, 9, 2, 31), 5);
    expect([r.getHours(), r.getMinutes(), r.getSeconds()]).toEqual([9, 5, 0]);
  });
  it("mantém um valor já certo", () => {
    const r = roundUpToMinutes(new Date(2026, 11, 4, 9, 10, 0, 0), 5);
    expect(r.getMinutes()).toBe(10);
  });
});
