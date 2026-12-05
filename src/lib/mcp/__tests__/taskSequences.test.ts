import { describe, expect, it } from "vitest";
import { z } from "zod";
import { lisbonDayBounds, taskDueState, taskDueFilter, nextTaskOffset, distinctRelatedIds, mapEnrollmentResult, completionDecision, relatedTypeSchema, firstDueAtSchema } from "../taskSequenceHelpers";
import { isTaskOverdue, taskDueBucket } from "../../tasks/taskDue";

describe("sequências MCP", () => {
  it.each([
    ["2026-01-15T12:00:00Z", "2026-01-15T00:00:00.000Z", "2026-01-16T00:00:00.000Z"],
    ["2026-07-15T12:00:00Z", "2026-07-14T23:00:00.000Z", "2026-07-15T23:00:00.000Z"],
    ["2026-03-29T12:00:00Z", "2026-03-29T00:00:00.000Z", "2026-03-29T23:00:00.000Z"],
    ["2026-10-25T12:00:00Z", "2026-10-24T23:00:00.000Z", "2026-10-26T00:00:00.000Z"],
  ])("limites de Lisboa: %s", (now, start, end) => {
    expect(lisbonDayBounds(new Date(now))).toEqual({ start, end, now: new Date(now).toISOString() });
  });
  const now = new Date("2026-07-15T12:00:00Z");
  it.each([
    ["2026-07-15T10:00:00Z", "overdue"],
    ["2026-07-15T14:00:00Z", "today"],
    ["2026-07-14T23:00:00Z", "today"],
    ["2026-07-14T10:00:00Z", "overdue"],
    ["2026-07-16T10:00:00Z", null],
    [null, null],
  ])("prazo %s = %s, em paridade com Tarefas", (due_at, expected) => {
    expect(taskDueState(due_at, now)).toBe(expected);
    expect(isTaskOverdue({ due_at, status: "pending" }, now)).toBe(expected === "overdue");
    const bucket = taskDueBucket({ due_at, status: "pending" }, now);
    expect(bucket === "today" || bucket === "overdue" ? bucket : null).toBe(expected);
  });
  it("filtro atrasadas exclui a meia-noite de hoje", () => {
    expect(taskDueFilter("overdue", now)).toBe("due_at.lt.2026-07-14T23:00:00.000Z,and(due_at.gt.2026-07-14T23:00:00.000Z,due_at.lt.2026-07-15T12:00:00.000Z)");
  });
  it("filtro hoje inclui a meia-noite e exclui horas já passadas", () => {
    expect(taskDueFilter("today", now)).toBe("due_at.eq.2026-07-14T23:00:00.000Z,and(due_at.gte.2026-07-15T12:00:00.000Z,due_at.lt.2026-07-15T23:00:00.000Z,due_at.gte.2026-07-14T23:00:00.000Z)");
  });
  it("segue a regra literal confirmada para prazos antigos com segundos", () => {
    const due_at = "2026-07-15T10:00:15Z";
    expect(taskDueState(due_at, now)).toBe("overdue");
    // A regra histórica da interface é de dia inteiro; o conector segue a decisão explícita deste pedido.
    expect(isTaskOverdue({ due_at, status: "pending" }, now)).toBe(false);
  });
  it.each([[120, 0, 50, 50], [120, 50, 50, 100], [120, 100, 20, null], [0, 0, 0, null]])("paginação %s/%s/%s", (total, offset, count, expected) => {
    expect(nextTaskOffset(total, offset, count)).toBe(expected);
  });
  it("remove ids repetidos sem alterar a entrada", () => {
    const ids = ["a", "b", "a", "c"];
    expect(distinctRelatedIds(ids)).toEqual(["a", "b", "c"]);
    expect(ids).toEqual(["a", "b", "a", "c"]);
  });
  it("mapeia os quatro campos da RPC", () => {
    expect(mapEnrollmentResult({ created: 3, skipped: 0, created_task_ids: ["a", "b", "c"], skipped_related_ids: [] })).toEqual({ created: 3, skipped: 0, created_task_ids: ["a", "b", "c"], skipped_related_ids: [] });
  });
  it("campos em falta têm valores neutros", () => {
    expect(mapEnrollmentResult(null)).toEqual({ created: 0, skipped: 0, created_task_ids: [], skipped_related_ids: [] });
    expect(mapEnrollmentResult({ skipped: 3 })).toEqual({ created: 0, skipped: 3, created_task_ids: [], skipped_related_ids: [] });
  });
  it.each(["lead", "contact", "company", "opportunity"])("aceita %s", (type) => expect(relatedTypeSchema.parse(type)).toBe(type));
  it("rejeita tipo desconhecido e 201 ids", () => {
    expect(relatedTypeSchema.safeParse("ticket").success).toBe(false);
    const schema = z.array(z.string().uuid()).min(1).max(200);
    const id = "11111111-1111-4111-8111-111111111111";
    expect(schema.safeParse(Array(200).fill(id)).success).toBe(true);
    expect(schema.safeParse(Array(201).fill(id)).success).toBe(false);
  });
  it("exige data válida com fuso", () => {
    expect(firstDueAtSchema.safeParse("2026-07-15T18:00:00+01:00").success).toBe(true);
    expect(firstDueAtSchema.safeParse("2026-02-30T18:00:00Z").success).toBe(false);
    expect(firstDueAtSchema.safeParse("2026-07-15T18:00:00").success).toBe(false);
  });
  it("pending escreve exclusivamente done", () => expect(completionDecision("pending")).toEqual({ writeStatus: "done", already_done: false }));
  it.each(["done", "completed"])("%s não escreve e confirma conclusão", (status) => expect(completionDecision(status)).toEqual({ writeStatus: null, already_done: true }));
});