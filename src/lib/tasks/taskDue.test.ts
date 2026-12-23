import { describe, expect, it } from "vitest";
import {
  addDaysYmd,
  diffDaysYmd,
  formatYmdShort,
  groupTasksByDue,
  isTaskOverdue,
  isValidYmd,
  sortTasksWithinDay,
  startOfWeekYmd,
  taskDueBucket,
  taskDueHasTime,
  taskDueTimeLabel,
  taskDueYmd,
  weekDaysYmd,
} from "./taskDue";

// Terça-feira, 1 de dezembro de 2026, 21:00 em Lisboa (UTC+0 no inverno).
const NOW = new Date("2026-12-01T21:00:00.000Z");
const pending = (due_at: string | null) => ({ due_at, status: "pending" });

describe("taskDueHasTime", () => {
  it("reconhece uma hora escolhida", () => {
    expect(taskDueHasTime("2026-12-01T10:00:00.000Z")).toBe(true);
  });
  it("trata meia-noite e prazos criados com 'agora' como dia inteiro", () => {
    expect(taskDueHasTime("2026-12-01T00:00:00.000Z")).toBe(false);
    expect(taskDueHasTime("2026-12-01T10:15:42.512Z")).toBe(false);
    expect(taskDueHasTime(null)).toBe(false);
  });
  it("usa a hora de Lisboa no verão (UTC+1)", () => {
    // 23:00 UTC = 00:00 em Lisboa no verão → dia inteiro.
    expect(taskDueHasTime("2026-07-09T23:00:00.000Z")).toBe(false);
    expect(taskDueTimeLabel("2026-07-10T08:30:00.000Z")).toBe("09:30");
  });
});

describe("isTaskOverdue", () => {
  it("marca como atrasada a tarefa de hoje cuja hora já passou", () => {
    expect(isTaskOverdue(pending("2026-12-01T10:00:00.000Z"), NOW)).toBe(true);
  });
  it("não marca a tarefa de hoje cuja hora ainda não chegou", () => {
    expect(isTaskOverdue(pending("2026-12-01T22:30:00.000Z"), NOW)).toBe(false);
  });
  it("tarefa de dia inteiro só fica atrasada no dia seguinte", () => {
    expect(isTaskOverdue(pending("2026-12-01T00:00:00.000Z"), NOW)).toBe(false);
    expect(isTaskOverdue(pending("2026-11-30T00:00:00.000Z"), NOW)).toBe(true);
  });
  it("ignora tarefas concluídas e sem prazo", () => {
    expect(isTaskOverdue({ due_at: "2026-11-29T00:10:00.000Z", status: "done" }, NOW)).toBe(false);
    expect(isTaskOverdue({ due_at: "2026-11-29T00:10:00.000Z", status: "completed" }, NOW)).toBe(false);
    expect(isTaskOverdue(pending(null), NOW)).toBe(false);
  });
});

describe("taskDueBucket e groupTasksByDue", () => {
  it("distribui pelos grupos de prazo", () => {
    expect(taskDueBucket(pending("2026-11-29T00:10:00.000Z"), NOW)).toBe("overdue");
    expect(taskDueBucket(pending("2026-12-01T22:30:00.000Z"), NOW)).toBe("today");
    expect(taskDueBucket(pending("2026-12-02T09:00:00.000Z"), NOW)).toBe("tomorrow");
    expect(taskDueBucket(pending("2026-12-04T09:00:00.000Z"), NOW)).toBe("week");
    expect(taskDueBucket(pending("2026-12-06T09:00:00.000Z"), NOW)).toBe("week"); // domingo
    expect(taskDueBucket(pending("2026-12-07T09:00:00.000Z"), NOW)).toBe("later"); // segunda seguinte
    expect(taskDueBucket(pending("2027-01-04T09:00:00.000Z"), NOW)).toBe("later");
    expect(taskDueBucket(pending(null), NOW)).toBe("none");
  });
  it("devolve os grupos pela ordem de urgência e omite os vazios", () => {
    const groups = groupTasksByDue(
      [pending(null), pending("2027-01-04T09:00:00.000Z"), pending("2026-11-29T00:10:00.000Z")],
      NOW,
    );
    expect(groups.map((g) => g.bucket)).toEqual(["overdue", "later", "none"]);
    expect(groups[0]!.label).toBe("Atrasadas");
  });
});

describe("dias de calendário", () => {
  it("calcula o dia do prazo em Lisboa", () => {
    expect(taskDueYmd("2026-12-04T09:00:00.000Z")).toBe("2026-12-04");
    expect(taskDueYmd("2026-07-09T23:30:00.000Z")).toBe("2026-07-10");
    expect(taskDueYmd(null)).toBeNull();
  });
  it("soma dias e atravessa meses e anos", () => {
    expect(addDaysYmd("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysYmd("2026-12-01", -1)).toBe("2026-11-30");
    expect(diffDaysYmd("2026-12-04", "2026-12-01")).toBe(3);
  });
  it("a semana começa à segunda-feira", () => {
    expect(startOfWeekYmd("2026-12-04")).toBe("2026-11-30");
    expect(startOfWeekYmd("2026-12-06")).toBe("2026-11-30");
    expect(weekDaysYmd("2026-12-04")).toEqual([
      "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06",
    ]);
  });
  it("valida e formata datas", () => {
    expect(isValidYmd("2026-12-04")).toBe(true);
    expect(isValidYmd("2026-02-30")).toBe(false);
    expect(isValidYmd("04/12/2026")).toBe(false);
    expect(formatYmdShort("2026-12-04")).toBe("04/12/2026");
  });
});

describe("sortTasksWithinDay", () => {
  it("põe as tarefas de dia inteiro primeiro e depois ordena por hora", () => {
    const sorted = sortTasksWithinDay([
      pending("2026-12-04T15:00:00.000Z"),
      pending("2026-12-04T00:00:00.000Z"),
      pending("2026-12-04T09:00:00.000Z"),
    ]);
    expect(sorted.map((t) => t.due_at)).toEqual([
      "2026-12-04T00:00:00.000Z",
      "2026-12-04T09:00:00.000Z",
      "2026-12-04T15:00:00.000Z",
    ]);
  });
});
