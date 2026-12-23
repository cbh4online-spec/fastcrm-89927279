/**
 * Regras do ecrã de Alertas: o que entra na lista e por que ordem.
 * Mantidas fora do hook para poderem ser testadas sem base de dados.
 */
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { addDaysYmd, isTaskOverdue, taskDueYmd, weekDaysYmd } from "@/lib/tasks/taskDue";

/**
 * Uma tarefa só é alerta quando exige atenção agora: está atrasada ou vence hoje.
 * Tarefas futuras e sem data continuam na página de Tarefas, mas não nos Alertas.
 */
export function taskBelongsInAlerts(task: { due_at: string | null }, now: Date = new Date()): boolean {
  if (!task.due_at) return false;
  if (isTaskOverdue({ due_at: task.due_at }, now)) return true;
  return taskDueYmd(task.due_at) === lisbonTodayYmd(now);
}

/** Períodos do filtro de tarefas no ecrã de Alertas. "action" é a vista por omissão. */
export type TaskAlertPeriod = "action" | "overdue" | "today" | "tomorrow" | "week" | "all" | "date";

export const TASK_ALERT_PERIODS: { id: Exclude<TaskAlertPeriod, "date">; label: string }[] = [
  { id: "action", label: "Por tratar" },
  { id: "overdue", label: "Atrasadas" },
  { id: "today", label: "Hoje" },
  { id: "tomorrow", label: "Amanhã" },
  { id: "week", label: "Esta semana" },
  { id: "all", label: "Todas" },
];

/**
 * Diz se uma tarefa pendente pertence ao período escolhido (dias de calendário em Lisboa).
 * "action" = atrasadas ou de hoje; "week" = segunda a domingo da semana corrente;
 * "date" = o dia indicado em `ymd` ("YYYY-MM-DD").
 */
export function taskMatchesPeriod(
  task: { due_at: string | null },
  period: TaskAlertPeriod,
  ymd: string | null = null,
  now: Date = new Date(),
): boolean {
  if (period === "all") return true;
  if (!task.due_at) return false;
  if (period === "action") return taskBelongsInAlerts(task, now);
  if (period === "overdue") return isTaskOverdue({ due_at: task.due_at }, now);
  const due = taskDueYmd(task.due_at);
  if (!due) return false;
  const today = lisbonTodayYmd(now);
  if (period === "today") return due === today;
  if (period === "tomorrow") return due === addDaysYmd(today, 1);
  if (period === "week") return weekDaysYmd(today).includes(due);
  return !!ymd && due === ymd;
}

interface IntegrationNotice {
  created_at: string;
  metadata?: unknown;
}

const META_HEALTH_SOURCE = "meta_lead_ads_health";

function healthInfo(notice: IntegrationNotice): { pageId: string; isFailure: boolean } | null {
  const meta = notice.metadata;
  if (!meta || typeof meta !== "object") return null;
  const record = meta as Record<string, unknown>;
  if (record["source"] !== META_HEALTH_SOURCE || record["page_id"] == null) return null;
  // As falhas trazem sempre a chave error_code (que pode ser null, p. ex. Página sem token);
  // o aviso de ligação reposta não traz a chave.
  return { pageId: String(record["page_id"]), isFailure: "error_code" in record };
}

/**
 * Avisos de ligação às Páginas do Facebook: mostra apenas o estado atual de cada Página.
 * Se a ligação já foi reposta, a falha e o aviso de reposição saem da lista;
 * se a falha continua, fica um único aviso (o mais recente), sem repetições.
 * As restantes notificações passam sem alterações e pela mesma ordem.
 *
 * `history` são os avisos de ligação mais recentes, lidos ou não: o estado de cada Página
 * decide-se por eles, para que marcar como lido o aviso de reposição não faça reaparecer a falha antiga.
 */
export function collapseIntegrationNotices<T extends IntegrationNotice>(
  notices: T[],
  history: IntegrationNotice[] = [],
): T[] {
  // Estado atual de cada Página: o aviso mais recente entre o histórico e a lista a mostrar.
  const stateByPage = new Map<string, { isFailure: boolean; time: number }>();
  for (const notice of [...history, ...notices]) {
    const info = healthInfo(notice);
    if (!info) continue;
    const time = new Date(notice.created_at).getTime();
    const current = stateByPage.get(info.pageId);
    if (!current || time > current.time) stateByPage.set(info.pageId, { isFailure: info.isFailure, time });
  }
  // Falha mais recente de cada Página dentro da lista a mostrar.
  const newestFailure = new Map<string, { notice: T; time: number }>();
  for (const notice of notices) {
    const info = healthInfo(notice);
    if (!info || !info.isFailure) continue;
    const time = new Date(notice.created_at).getTime();
    const current = newestFailure.get(info.pageId);
    if (!current || time > current.time) newestFailure.set(info.pageId, { notice, time });
  }
  return notices.filter((notice) => {
    const info = healthInfo(notice);
    if (!info) return true;
    if (!stateByPage.get(info.pageId)?.isFailure) return false;
    return newestFailure.get(info.pageId)?.notice === notice;
  });
}

const SEVERITY_RANK: Record<string, number> = { critical: 0, warning: 1, info: 2, success: 3 };

interface UrgencySortable {
  severity: string;
  created_at: string;
  due_at?: string | null | undefined;
}

/**
 * Ordem de urgência: críticos primeiro, depois atenção, depois informativos.
 * Dentro do mesmo nível, primeiro o prazo mais antigo e depois o item mais recente.
 */
export function compareByUrgency(a: UrgencySortable, b: UrgencySortable): number {
  const severity = (SEVERITY_RANK[a.severity] ?? 99) - (SEVERITY_RANK[b.severity] ?? 99);
  if (severity !== 0) return severity;
  if (a.due_at && b.due_at) {
    const due = new Date(a.due_at).getTime() - new Date(b.due_at).getTime();
    if (due !== 0) return due;
  } else if (a.due_at || b.due_at) {
    return a.due_at ? -1 : 1;
  }
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}
