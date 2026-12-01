/**
 * Regras únicas de prazo das tarefas (Europe/Lisbon).
 * Usadas pela página de Tarefas e pelos Alertas, para que "atrasada" signifique o mesmo em todo o lado.
 */
import { calendarDaysFromToday, lisbonTodayYmd } from "@/lib/dates/lisbonDays";

const TZ = "Europe/Lisbon";

export interface TaskDueLike {
  due_at: string | null;
  status?: string | null;
}

export type TaskDueBucket = "overdue" | "today" | "tomorrow" | "week" | "later" | "none";

export const TASK_DUE_BUCKET_ORDER: TaskDueBucket[] = ["overdue", "today", "tomorrow", "week", "later", "none"];

export const TASK_DUE_BUCKET_LABELS: Record<TaskDueBucket, string> = {
  overdue: "Atrasadas",
  today: "Hoje",
  tomorrow: "Amanhã",
  week: "Esta semana",
  later: "Mais tarde",
  none: "Sem data",
};

function lisbonHourMinute(date: Date): [number, number] {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return [get("hour"), get("minute")];
}

/**
 * Uma hora escolhida pelo utilizador tem segundos a zero e não é meia-noite.
 * Prazos criados com "agora" (segundos diferentes de zero) ou à meia-noite contam como "dia inteiro".
 * A meia-noite conta tanto em Lisboa como no fuso do browser, porque o diálogo de criação
 * guarda as tarefas sem hora à meia-noite local de quem as cria.
 */
export function taskDueHasTime(dueAt: string | null): boolean {
  if (!dueAt) return false;
  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) return false;
  if (date.getUTCSeconds() !== 0 || date.getUTCMilliseconds() !== 0) return false;
  if (date.getHours() === 0 && date.getMinutes() === 0) return false;
  const [hour, minute] = lisbonHourMinute(date);
  return hour !== 0 || minute !== 0;
}

/** Dia de calendário do prazo em Lisboa, como "YYYY-MM-DD". */
export function taskDueYmd(dueAt: string | null): string | null {
  if (!dueAt) return null;
  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) return null;
  return lisbonTodayYmd(date);
}

/** Hora do prazo em Lisboa ("HH:mm"), ou null quando a tarefa é de dia inteiro. */
export function taskDueTimeLabel(dueAt: string | null): string | null {
  if (!taskDueHasTime(dueAt)) return null;
  const [hour, minute] = lisbonHourMinute(new Date(dueAt as string));
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Tarefa atrasada: está pendente e o prazo já passou.
 * Com hora definida, fica atrasada assim que a hora passa; sem hora, só no dia seguinte.
 */
export function isTaskOverdue(task: TaskDueLike, now: Date = new Date()): boolean {
  if (!task.due_at) return false;
  if (task.status && task.status !== "pending") return false;
  const due = new Date(task.due_at);
  if (Number.isNaN(due.getTime())) return false;
  if (taskDueHasTime(task.due_at)) return due.getTime() < now.getTime();
  return calendarDaysFromToday(due, now) < 0;
}

/** Dias que faltam até ao domingo da semana corrente (semana começa à segunda-feira). */
function daysUntilEndOfWeek(now: Date): number {
  const [y, m, d] = lisbonTodayYmd(now).split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
  return weekday === 0 ? 0 : 7 - weekday;
}

/** Grupo de prazo de uma tarefa, para listas agrupadas. */
export function taskDueBucket(task: TaskDueLike, now: Date = new Date()): TaskDueBucket {
  if (!task.due_at) return "none";
  const due = new Date(task.due_at);
  if (Number.isNaN(due.getTime())) return "none";
  if (isTaskOverdue(task, now)) return "overdue";
  const days = calendarDaysFromToday(due, now);
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  if (days <= daysUntilEndOfWeek(now)) return "week";
  return "later";
}

/** Agrupa tarefas por prazo, mantendo a ordem recebida dentro de cada grupo. */
export function groupTasksByDue<T extends TaskDueLike>(
  tasks: T[],
  now: Date = new Date(),
): { bucket: TaskDueBucket; label: string; tasks: T[] }[] {
  const groups = new Map<TaskDueBucket, T[]>();
  for (const task of tasks) {
    const bucket = taskDueBucket(task, now);
    const list = groups.get(bucket);
    if (list) list.push(task);
    else groups.set(bucket, [task]);
  }
  return TASK_DUE_BUCKET_ORDER.filter((bucket) => groups.has(bucket)).map((bucket) => ({
    bucket,
    label: TASK_DUE_BUCKET_LABELS[bucket],
    tasks: groups.get(bucket) as T[],
  }));
}

/** Ordena tarefas de um dia: dia inteiro primeiro, depois por hora. */
export function sortTasksWithinDay<T extends TaskDueLike>(tasks: T[]): T[] {
  return [...tasks].sort((a, b) => {
    const aTimed = taskDueHasTime(a.due_at);
    const bTimed = taskDueHasTime(b.due_at);
    if (aTimed !== bTimed) return aTimed ? 1 : -1;
    return new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime();
  });
}

/* ------------------------------------------------------------------ */
/* Aritmética de dias de calendário sobre "YYYY-MM-DD"                 */
/* ------------------------------------------------------------------ */

export function isValidYmd(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function ymdToUtc(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function utcToYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDaysYmd(ymd: string, days: number): string {
  const date = ymdToUtc(ymd);
  date.setUTCDate(date.getUTCDate() + days);
  return utcToYmd(date);
}

/** Segunda-feira da semana a que o dia pertence. */
export function startOfWeekYmd(ymd: string): string {
  const weekday = ymdToUtc(ymd).getUTCDay(); // 0 = domingo
  return addDaysYmd(ymd, weekday === 0 ? -6 : 1 - weekday);
}

/** Os sete dias (segunda a domingo) da semana a que o dia pertence. */
export function weekDaysYmd(ymd: string): string[] {
  const monday = startOfWeekYmd(ymd);
  return Array.from({ length: 7 }, (_, index) => addDaysYmd(monday, index));
}

export function diffDaysYmd(target: string, from: string): number {
  return Math.round((ymdToUtc(target).getTime() - ymdToUtc(from).getTime()) / 86_400_000);
}

/** "04/12/2026" */
export function formatYmdShort(ymd: string): string {
  const [y, m, d] = ymd.split("-");
  return `${d}/${m}/${y}`;
}

/** "sexta-feira, 4 de dezembro" */
export function formatYmdLong(ymd: string): string {
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(ymdToUtc(ymd));
}

/** "sex" */
export function formatYmdWeekday(ymd: string): string {
  return new Intl.DateTimeFormat("pt-PT", { timeZone: "UTC", weekday: "short" })
    .format(ymdToUtc(ymd))
    .replace(".", "");
}

/** Data local (meia-noite do browser) correspondente ao dia, para o componente de calendário. */
export function ymdToLocalDate(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Dia escolhido no componente de calendário (data local) como "YYYY-MM-DD". */
export function localDateToYmd(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
