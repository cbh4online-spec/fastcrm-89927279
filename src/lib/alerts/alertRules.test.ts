import { describe, expect, it } from "vitest";
import { collapseIntegrationNotices, compareByUrgency, taskBelongsInAlerts, taskMatchesPeriod } from "./alertRules";

// Terça-feira, 1 de dezembro de 2026, 21:00 em Lisboa.
const NOW = new Date("2026-12-01T21:00:00.000Z");

describe("taskBelongsInAlerts", () => {
  it("inclui tarefas atrasadas e as que vencem hoje", () => {
    expect(taskBelongsInAlerts({ due_at: "2026-11-29T00:10:00.000Z" }, NOW)).toBe(true);
    expect(taskBelongsInAlerts({ due_at: "2026-12-01T10:00:00.000Z" }, NOW)).toBe(true);
    expect(taskBelongsInAlerts({ due_at: "2026-12-01T22:30:00.000Z" }, NOW)).toBe(true);
  });
  it("exclui tarefas futuras e sem data", () => {
    expect(taskBelongsInAlerts({ due_at: "2026-12-02T09:00:00.000Z" }, NOW)).toBe(false);
    expect(taskBelongsInAlerts({ due_at: "2027-01-04T09:00:00.000Z" }, NOW)).toBe(false);
    expect(taskBelongsInAlerts({ due_at: null }, NOW)).toBe(false);
  });
});

describe("taskMatchesPeriod", () => {
  const overdue = { due_at: "2026-11-29T00:10:00.000Z" };
  const todayPast = { due_at: "2026-12-01T10:00:00.000Z" };
  const tomorrow = { due_at: "2026-12-02T09:00:00.000Z" };
  const friday = { due_at: "2026-12-04T09:00:00.000Z" };
  const january = { due_at: "2027-01-04T09:00:00.000Z" };
  const undated = { due_at: null };
  const match = (task: { due_at: string | null }, period: Parameters<typeof taskMatchesPeriod>[1], ymd: string | null = null) =>
    taskMatchesPeriod(task, period, ymd, NOW);

  it("por tratar: atrasadas e de hoje", () => {
    expect([overdue, todayPast, tomorrow, january, undated].map((t) => match(t, "action"))).toEqual([true, true, false, false, false]);
  });
  it("atrasadas, hoje e amanhã", () => {
    expect([overdue, todayPast, tomorrow].map((t) => match(t, "overdue"))).toEqual([true, true, false]);
    expect([overdue, todayPast, tomorrow].map((t) => match(t, "today"))).toEqual([false, true, false]);
    expect([overdue, todayPast, tomorrow].map((t) => match(t, "tomorrow"))).toEqual([false, false, true]);
  });
  it("esta semana vai de segunda a domingo", () => {
    expect([overdue, todayPast, tomorrow, friday, january].map((t) => match(t, "week"))).toEqual([false, true, true, true, false]);
  });
  it("todas inclui as sem data; um dia concreto só as desse dia", () => {
    expect([january, undated].map((t) => match(t, "all"))).toEqual([true, true]);
    expect([friday, tomorrow, undated].map((t) => match(t, "date", "2026-12-04"))).toEqual([true, false, false]);
    expect(match(january, "date", "2027-01-04")).toBe(true);
    expect(match(friday, "date", null)).toBe(false);
  });
});

describe("collapseIntegrationNotices", () => {
  const failure = (id: string, page: string, at: string) => ({
    id, created_at: at, metadata: { source: "meta_lead_ads_health", page_id: page, error_code: 190 },
  });
  const restored = (id: string, page: string, at: string) => ({
    id, created_at: at, metadata: { source: "meta_lead_ads_health", page_id: page },
  });
  const other = (id: string, at: string) => ({ id, created_at: at, metadata: { source: "lead" } });

  it("remove falha e reposição quando a ligação já foi reposta", () => {
    const result = collapseIntegrationNotices([
      restored("r2", "p1", "2026-11-30T12:00:00Z"),
      failure("f2", "p1", "2026-11-30T11:00:00Z"),
      restored("r1", "p1", "2026-11-30T10:00:00Z"),
      failure("f1", "p1", "2026-11-30T09:00:00Z"),
      other("lead", "2026-11-30T08:00:00Z"),
    ]);
    expect(result.map((n) => n.id)).toEqual(["lead"]);
  });
  it("mantém um único aviso enquanto a falha continua", () => {
    const result = collapseIntegrationNotices([
      failure("f2", "p1", "2026-11-30T11:00:00Z"),
      restored("r1", "p1", "2026-11-30T10:00:00Z"),
      failure("f1", "p1", "2026-11-30T09:00:00Z"),
    ]);
    expect(result.map((n) => n.id)).toEqual(["f2"]);
  });
  it("trata como falha o aviso com error_code nulo (Página sem token)", () => {
    const noToken = { id: "n", created_at: "2026-11-30T11:00:00Z", metadata: { source: "meta_lead_ads_health", page_id: "p1", error_code: null } };
    expect(collapseIntegrationNotices([noToken]).map((n) => n.id)).toEqual(["n"]);
  });
  it("decide o estado pelo histórico, mesmo que a reposição já tenha sido lida", () => {
    const unread = [failure("f1", "p1", "2026-11-30T09:00:00Z")];
    const history = [restored("r1", "p1", "2026-11-30T10:00:00Z"), failure("f1", "p1", "2026-11-30T09:00:00Z")];
    expect(collapseIntegrationNotices(unread, history)).toEqual([]);
  });
  it("trata cada Página em separado e não toca nas outras notificações", () => {
    const result = collapseIntegrationNotices([
      failure("a", "p1", "2026-11-30T11:00:00Z"),
      restored("b", "p2", "2026-11-30T10:00:00Z"),
      failure("c", "p2", "2026-11-30T09:00:00Z"),
      other("d", "2026-11-30T08:00:00Z"),
      { id: "e", created_at: "2026-11-30T07:00:00Z", metadata: null },
    ]);
    expect(result.map((n) => n.id)).toEqual(["a", "d", "e"]);
  });
});

describe("compareByUrgency", () => {
  it("ordena por nível, depois por prazo mais antigo, depois por mais recente", () => {
    const items = [
      { id: "info-novo", severity: "info", created_at: "2026-12-01T10:00:00Z" },
      { id: "critico-sem-prazo", severity: "critical", created_at: "2026-12-01T09:00:00Z" },
      { id: "critico-prazo-recente", severity: "critical", created_at: "2026-11-01T00:00:00Z", due_at: "2026-12-01T10:00:00Z" },
      { id: "atencao", severity: "warning", created_at: "2026-11-20T00:00:00Z" },
      { id: "critico-prazo-antigo", severity: "critical", created_at: "2026-11-01T00:00:00Z", due_at: "2026-11-29T00:10:00Z" },
      { id: "info-antigo", severity: "info", created_at: "2026-11-01T10:00:00Z" },
    ];
    expect([...items].sort(compareByUrgency).map((i) => i.id)).toEqual([
      "critico-prazo-antigo", "critico-prazo-recente", "critico-sem-prazo", "atencao", "info-novo", "info-antigo",
    ]);
  });
});
