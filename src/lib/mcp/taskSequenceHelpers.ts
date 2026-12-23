import { z } from "zod";
import { fromZonedTime } from "date-fns-tz";
import { addDaysYmd } from "../tasks/taskDue";
import { lisbonTodayYmd } from "../dates/lisbonDays";

export const relatedTypeSchema = z.enum(["lead", "contact", "company", "opportunity"]);
export const firstDueAtSchema = z.string().datetime({ offset: true }).refine((value) => Number.isFinite(Date.parse(value)), "Indique uma data/hora válida com fuso.");
export function distinctRelatedIds(ids: string[]) { return [...new Set(ids)]; }
export function mapEnrollmentResult(value: unknown) {
  const row = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const count = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0;
  const ids = (v: unknown) => Array.isArray(v) ? v.filter((id): id is string => typeof id === "string") : [];
  return { created: count(row["created"]), skipped: count(row["skipped"]), created_task_ids: ids(row["created_task_ids"]), skipped_related_ids: ids(row["skipped_related_ids"]) };
}
export function nextTaskOffset(total: number, offset: number, count: number): number | null {
  return count > 0 && offset + count < total ? offset + count : null;
}
export function lisbonDayBounds(now: Date) {
  const today = lisbonTodayYmd(now);
  return { start: fromZonedTime(`${today}T00:00:00`, "Europe/Lisbon").toISOString(), end: fromZonedTime(`${addDaysYmd(today, 1)}T00:00:00`, "Europe/Lisbon").toISOString(), now: now.toISOString() };
}
export function taskDueFilter(due: "overdue" | "today", now: Date) {
  const { start, end, now: instant } = lisbonDayBounds(now);
  return due === "overdue"
    ? `due_at.lt.${start},and(due_at.gt.${start},due_at.lt.${instant})`
    : `due_at.eq.${start},and(due_at.gte.${instant},due_at.lt.${end},due_at.gte.${start})`;
}
/** MCP follows the explicitly requested timestamp rule, including legacy timestamps with seconds.
 * The shared UI's legacy whole-day heuristic is deliberately not applied to these server filters.
 */
export function taskDueState(dueAt: string | null, now: Date): "overdue" | "today" | null {
  if (!dueAt || !Number.isFinite(Date.parse(dueAt))) return null;
  const { start, end } = lisbonDayBounds(now);
  const value = Date.parse(dueAt), beginning = Date.parse(start);
  if (value < beginning || (value > beginning && value < now.getTime())) return "overdue";
  return value >= beginning && value < Date.parse(end) ? "today" : null;
}
export function completionDecision(status: string) {
  return { writeStatus: status === "pending" ? "done" as const : null, already_done: status === "done" || status === "completed" };
}