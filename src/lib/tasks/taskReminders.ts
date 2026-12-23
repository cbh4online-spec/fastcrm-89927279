/**
 * Avisos das tarefas do dia (sino, aviso ao abrir o FastCRM e notificação antes da hora).
 * Lógica pura: o estado de prazo vem sempre de taskDue.ts (Europe/Lisbon), para os avisos
 * nunca discordarem da página de Tarefas sobre o que está «Atrasada» ou é «Hoje».
 */
import { taskDueBucket, taskDueHasTime, type TaskDueLike } from "./taskDue";
import { compareTasksByDayAndPriority } from "./taskPriority";

export interface ReminderTask extends TaskDueLike {
  id: string;
  title: string;
  assigned_to?: string | null | undefined;
  priority?: string | null | undefined;
}

/** Minutos de antecedência do aviso de uma tarefa com hora marcada. */
export const DUE_SOON_MINUTES = 15;

/**
 * Tarefas da pessoa: atribuídas a ela, ou sem responsável (de toda a equipa — muitas tarefas
 * são criadas sem responsável e sem autor gravado, e não podem ficar sem aviso).
 */
export function isMyTask(task: ReminderTask, userId: string): boolean {
  return task.assigned_to ? task.assigned_to === userId : true;
}

export function myTaskSummary(tasks: ReminderTask[], userId: string, now: Date = new Date()) {
  const mine = tasks.filter((t) => (t.status ?? "pending") === "pending" && isMyTask(t, userId));
  const overdue = mine.filter((t) => taskDueBucket(t, now) === "overdue").sort(compareTasksByDayAndPriority);
  const today = mine.filter((t) => taskDueBucket(t, now) === "today").sort(compareTasksByDayAndPriority);
  return { overdue, today, total: overdue.length + today.length };
}

/** Tarefas com hora marcada que vencem nos próximos `minutes` minutos (ainda não atrasadas). */
export function dueSoonTasks<T extends ReminderTask>(tasks: T[], now: Date = new Date(), minutes = DUE_SOON_MINUTES): T[] {
  const limit = now.getTime() + minutes * 60_000;
  return tasks.filter((t) => {
    if (!t.due_at || !taskDueHasTime(t.due_at)) return false;
    const at = new Date(t.due_at).getTime();
    return at > now.getTime() && at <= limit;
  });
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** «3 tarefas para hoje · 1 atrasada» */
export function summaryText(summary: { overdue: unknown[]; today: unknown[] }): string {
  const parts: string[] = [];
  if (summary.today.length) parts.push(`${plural(summary.today.length, "tarefa", "tarefas")} para hoje`);
  if (summary.overdue.length) parts.push(plural(summary.overdue.length, "atrasada", "atrasadas"));
  return parts.join(" · ");
}
