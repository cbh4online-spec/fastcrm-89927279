/**
 * Regras do ecrã de Alertas: o que entra na lista e por que ordem.
 * Mantidas fora do hook para poderem ser testadas sem base de dados.
 */
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { isTaskOverdue, taskDueYmd } from "@/lib/tasks/taskDue";

/**
 * Uma tarefa só é alerta quando exige atenção agora: está atrasada ou vence hoje.
 * Tarefas futuras e sem data continuam na página de Tarefas, mas não nos Alertas.
 */
export function taskBelongsInAlerts(task: { due_at: string | null }, now: Date = new Date()): boolean {
  if (!task.due_at) return false;
  if (isTaskOverdue({ due_at: task.due_at }, now)) return true;
  return taskDueYmd(task.due_at) === lisbonTodayYmd(now);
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
  if (record.source !== META_HEALTH_SOURCE || record.page_id == null) return null;
  return { pageId: String(record.page_id), isFailure: record.error_code != null };
}

/**
 * Avisos de ligação às Páginas do Facebook: mostra apenas o estado atual de cada Página.
 * Se a ligação já foi reposta, a falha e o aviso de reposição saem da lista;
 * se a falha continua, fica um único aviso (o mais recente), sem repetições.
 * As restantes notificações passam sem alterações e pela mesma ordem.
 */
export function collapseIntegrationNotices<T extends IntegrationNotice>(notices: T[]): T[] {
  const latestByPage = new Map<string, { notice: T; isFailure: boolean; time: number }>();
  for (const notice of notices) {
    const info = healthInfo(notice);
    if (!info) continue;
    const time = new Date(notice.created_at).getTime();
    const current = latestByPage.get(info.pageId);
    if (!current || time > current.time) {
      latestByPage.set(info.pageId, { notice, isFailure: info.isFailure, time });
    }
  }
  return notices.filter((notice) => {
    const info = healthInfo(notice);
    if (!info) return true;
    const latest = latestByPage.get(info.pageId);
    return !!latest && latest.isFailure && latest.notice === notice;
  });
}

const SEVERITY_RANK: Record<string, number> = { critical: 0, warning: 1, info: 2, success: 3 };

interface UrgencySortable {
  severity: string;
  created_at: string;
  due_at?: string | null;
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
