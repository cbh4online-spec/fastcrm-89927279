import { expect, test } from "bun:test";

import { initials, leadAge, taskMargin, todayHeading, type Task } from "./crm-labels";

const base: Task = { id: "1", title: "Ligar", dueAt: null, due: "none", timeLabel: null, priority: null, relatedType: null };

test("a margem mostra a hora nas tarefas de hoje com hora e «Dia» nas de dia inteiro", () => {
  expect(taskMargin({ ...base, due: "today", dueAt: "2026-12-18T15:30:00.000Z", timeLabel: "15:30" })).toBe("15:30");
  expect(taskMargin({ ...base, due: "today", dueAt: "2026-12-18T00:00:00.000Z", timeLabel: null })).toBe("Dia");
});

test("a margem mostra a data curta de Lisboa nas atrasadas e um traço sem data", () => {
  expect(taskMargin({ ...base, due: "overdue", dueAt: "2026-12-15T10:00:00.000Z", timeLabel: "10:00" })).toBe("15 dez");
  expect(taskMargin(base)).toBe("—");
});

test("idade da lead em palavras simples", () => {
  const now = new Date("2026-12-18T12:00:00.000Z");
  expect(leadAge("2026-12-18T11:40:00.000Z", now)).toBe("há 20 min");
  expect(leadAge("2026-12-17T12:00:00.000Z", now)).toBe("há 1 dia");
});

test("iniciais", () => {
  expect(initials("Marta Antunes Reis")).toBe("MR");
  expect(initials("  ")).toBe("?");
});

test("o título do dia usa o calendário de Lisboa", () => {
  expect(todayHeading(new Date("2026-12-18T23:30:00.000Z"))).toBe("Sexta-feira, 18 de dezembro");
  expect(todayHeading(new Date("2026-07-18T23:30:00.000Z"))).toBe("Domingo, 19 de julho");
});
