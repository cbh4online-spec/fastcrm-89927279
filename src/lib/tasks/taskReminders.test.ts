import { describe, expect, it } from "vitest";
import { dueSoonTasks, isMyTask, myTaskSummary, summaryText } from "./taskReminders";

// Sexta-feira, 4 de dezembro de 2026, 09:50 em Lisboa (UTC+0 no inverno).
const NOW = new Date("2026-12-04T09:50:00.000Z");
const task = (id: string, due_at: string | null, extra: Record<string, unknown> = {}) => ({
  id, title: `Tarefa ${id}`, due_at, status: "pending", assigned_to: null as string | null, ...extra,
});

describe("isMyTask", () => {
  it("atribuídas a mim ou sem responsável", () => {
    expect(isMyTask(task("a", null, { assigned_to: "u1" }), "u1")).toBe(true);
    expect(isMyTask(task("b", null, { assigned_to: "u2" }), "u1")).toBe(false);
    expect(isMyTask(task("c", null), "u1")).toBe(true);
  });
});

describe("myTaskSummary", () => {
  const tasks = [
    task("ontem", "2026-12-03T00:00:00.000Z"),
    task("hoje-9h", "2026-12-04T09:00:00.000Z"),
    task("hoje-10h-alta", "2026-12-04T10:00:00.000Z", { priority: "high" }),
    task("hoje-diainteiro", "2026-12-04T00:00:00.000Z"),
    task("amanha", "2026-12-05T10:00:00.000Z"),
    task("de-outro", "2026-12-04T11:00:00.000Z", { assigned_to: "u2" }),
    task("feita", "2026-12-04T11:00:00.000Z", { status: "done" }),
  ];
  it("separa atrasadas e de hoje, só da pessoa e só pendentes", () => {
    const s = myTaskSummary(tasks, "u1", NOW);
    expect(s.overdue.map((x) => x.id)).toEqual(["ontem", "hoje-9h"]);
    expect(s.today.map((x) => x.id)).toEqual(["hoje-10h-alta", "hoje-diainteiro"]);
    expect(s.total).toBe(4);
    expect(summaryText(s)).toBe("2 tarefas para hoje · 2 atrasadas");
  });
  it("singular", () => {
    expect(summaryText({ today: [1], overdue: [] })).toBe("1 tarefa para hoje");
    expect(summaryText({ today: [], overdue: [1] })).toBe("1 atrasada");
  });
});

describe("dueSoonTasks", () => {
  it("só tarefas com hora nos próximos 15 minutos", () => {
    const soon = dueSoonTasks([
      task("10h", "2026-12-04T10:00:00.000Z"),
      task("10h30", "2026-12-04T10:30:00.000Z"),
      task("diainteiro", "2026-12-04T00:00:00.000Z"),
      task("passada", "2026-12-04T09:40:00.000Z"),
    ], NOW);
    expect(soon.map((x) => x.id)).toEqual(["10h"]);
  });
});
