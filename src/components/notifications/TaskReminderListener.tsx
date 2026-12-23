import { useEffect } from "react";
import { useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";
import { useTaskReminders } from "@/hooks/useTaskReminders";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";
import { desktopAlertsState, enableDesktopAlerts, showDesktopAlert } from "@/lib/leads/arrival";
import { taskDueTimeLabel } from "@/lib/tasks/taskDue";
import { dueSoonTasks, summaryText, type ReminderTask } from "@/lib/tasks/taskReminders";

type RelatedTask = ReminderTask & { related_type?: string | null | undefined; related_id?: string | null | undefined };

function taskLink(task: RelatedTask): string {
  if (task.related_id) {
    if (task.related_type === "lead") return `/dashboard/leads/${task.related_id}`;
    if (task.related_type === "contact") return `/dashboard/contacts/${task.related_id}`;
    if (task.related_type === "company") return `/dashboard/companies/${task.related_id}`;
  }
  return "/dashboard/tasks";
}

/**
 * Avisos de tarefas: um resumo das tarefas do dia na primeira abertura de cada dia e um aviso
 * 15 minutos antes de cada tarefa com hora marcada (com notificação do sistema se autorizada).
 * Funciona enquanto o FastCRM está aberto num separador.
 */
export function TaskReminderListener() {
  const navigate = useNavigate();
  const { summary, now, userId, workspaceId, isLoading } = useTaskReminders();
  const today = lisbonTodayYmd(now);

  // Resumo diário (uma vez por dia, por pessoa e workspace).
  useEffect(() => {
    if (isLoading || !userId || !workspaceId || summary.total === 0) return;
    const key = `fastcrm:task-digest:${workspaceId}:${userId}`;
    if (safeStorageGet("local", key) === today) return;
    safeStorageSet("local", key, today);

    const text = summaryText(summary);
    const open = () => navigate(`/dashboard/tasks?vista=agenda&dia=${today}`);
    const show = summary.overdue.length ? toast.warning : toast.info;
    show("Tarefas de hoje", {
      id: `task-digest-${today}`,
      description: text,
      duration: 20_000,
      closeButton: true,
      action: { label: "Ver tarefas", onClick: open },
      cancel: desktopAlertsState() === "default"
        ? { label: "Avisar no computador", onClick: () => void enableDesktopAlerts() }
        : undefined,
    });
    showDesktopAlert("Tarefas de hoje", text, open);
  }, [isLoading, userId, workspaceId, summary, today, navigate]);

  // Aviso antes da hora de cada tarefa (uma vez por tarefa e por dia).
  useEffect(() => {
    if (!userId || !workspaceId) return;
    const soon = dueSoonTasks(summary.today as RelatedTask[], now);
    if (soon.length === 0) return;
    const key = `fastcrm:task-soon:${workspaceId}:${userId}:${today}`;
    let notified: string[] = [];
    try {
      notified = JSON.parse(safeStorageGet("local", key) ?? "[]");
    } catch {
      notified = [];
    }
    const fresh = soon.filter((t) => !notified.includes(t.id));
    if (fresh.length === 0) return;
    safeStorageSet("local", key, JSON.stringify([...notified, ...fresh.map((t) => t.id)].slice(-200)));

    for (const task of fresh) {
      const time = taskDueTimeLabel(task.due_at);
      const open = () => navigate(taskLink(task));
      const description = time ? `Às ${time}` : undefined;
      toast.warning(task.title, {
        id: `task-soon-${task.id}`,
        description: description ? `${description} · daqui a poucos minutos` : undefined,
        duration: Infinity,
        closeButton: true,
        action: { label: "Abrir", onClick: open },
      });
      showDesktopAlert(`Tarefa: ${task.title}`, description, open);
    }
  }, [summary, now, userId, workspaceId, today, navigate]);

  return null;
}
