/**
 * Ordem das tarefas: primeiro o dia (Europe/Lisbon, ver taskDue.ts), dentro do mesmo dia a
 * importância (Alta → Média → Baixa) e depois a hora (dia inteiro primeiro). Sem data no fim.
 * Lógica pura, usada pela Lista, pelo Foco de hoje e pela Agenda.
 */
import { taskDueHasTime, taskDueYmd, type TaskDueLike } from "./taskDue";

export type TaskPriorityValue = "high" | "medium" | "low";

export interface TaskOrderLike extends TaskDueLike {
  priority?: string | null | undefined;
}

const RANK: Record<TaskPriorityValue, number> = { high: 0, medium: 1, low: 2 };

/** Prioridade normalizada: valores antigos («urgent») contam como Alta; vazio conta como Média. */
export function normalizeTaskPriority(value: string | null | undefined): TaskPriorityValue {
  if (value === "high" || value === "urgent") return "high";
  if (value === "low") return "low";
  return "medium";
}

export function compareTasksByDayAndPriority(a: TaskOrderLike, b: TaskOrderLike): number {
  const dayA = taskDueYmd(a.due_at);
  const dayB = taskDueYmd(b.due_at);
  if (dayA !== dayB) {
    if (!dayA) return 1;
    if (!dayB) return -1;
    return dayA < dayB ? -1 : 1;
  }
  const rank = RANK[normalizeTaskPriority(a.priority)] - RANK[normalizeTaskPriority(b.priority)];
  if (rank !== 0) return rank;
  const timedA = taskDueHasTime(a.due_at);
  const timedB = taskDueHasTime(b.due_at);
  if (timedA !== timedB) return timedA ? 1 : -1;
  return new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime();
}

export function sortTasksByDayAndPriority<T extends TaskOrderLike>(tasks: T[]): T[] {
  return [...tasks].sort(compareTasksByDayAndPriority);
}
