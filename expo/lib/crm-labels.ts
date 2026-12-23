import type { ListMyTasksOutput } from "./api.gen";

// O mesmo literal que api.gen exporta como UNKNOWN_ENUM_VALUE; repetido aqui para este módulo não carregar a app nos testes.
const UNKNOWN_ENUM_VALUE = "__unknown__" as const;

export type Task = ListMyTasksOutput["tasks"][number];
export type TaskDue = Task["due"];

// Os mesmos nomes de grupo que a página de Tarefas do FastCRM usa.
const DUE_LABELS: Record<TaskDue, string> = {
  overdue: "Atrasadas",
  today: "Hoje",
  tomorrow: "Amanhã",
  week: "Esta semana",
  later: "Mais tarde",
  none: "Sem data",
  [UNKNOWN_ENUM_VALUE]: "Outras",
};

export const DUE_ORDER: TaskDue[] = ["overdue", "today", "tomorrow", "week", "later", "none", UNKNOWN_ENUM_VALUE];

export function dueLabel(due: TaskDue): string {
  return DUE_LABELS[due];
}

// Nomes próprios em vez dos do sistema: o motor do telemóvel nem sempre traz os nomes pt-PT.
const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WEEKDAYS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

const LISBON_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Lisbon",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function lisbonYmd(date: Date): [number, number, number] {
  const parts = LISBON_PARTS.formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return [get("year"), get("month"), get("day")];
}

/** O que vai na margem da linha: a hora, «Dia» para dia inteiro de hoje, ou a data curta. */
export function taskMargin(task: Task): string {
  if (task.due === "today" || task.due === "tomorrow") return task.timeLabel ?? "Dia";
  if (!task.dueAt) return "—";
  const [, month, day] = lisbonYmd(new Date(task.dueAt));
  return `${day} ${MONTHS_SHORT[month - 1] ?? ""}`.trim();
}

export function todayHeading(now: Date = new Date()): string {
  const [year, month, day] = lisbonYmd(now);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${WEEKDAYS[weekday] ?? ""}, ${day} de ${MONTHS[month - 1] ?? ""}`;
}

export function leadAge(createdAt: string, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - new Date(createdAt).getTime()) / 60000));
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? "") : "";
  return (first + last).toUpperCase() || "?";
}
