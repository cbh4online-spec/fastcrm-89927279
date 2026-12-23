import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useOptionalWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { myTaskSummary, type ReminderTask } from "@/lib/tasks/taskReminders";

/**
 * Tarefas pendentes da pessoa com prazo até amanhã (atrasadas incluídas), para o sino e os avisos.
 * Consulta leve (só colunas necessárias, só prazos próximos) para não pesar em todas as páginas;
 * a chave fica debaixo de ["tasks", workspace] para qualquer criação/edição de tarefa a atualizar.
 */
export function useTaskReminders() {
  const { currentWorkspace } = useWorkspace();
  // A barra de topo também aparece em páginas fora do WorkspaceInstanceProvider.
  const workspaceClient = useOptionalWorkspaceInstance()?.workspaceClient ?? supabase;
  const { user } = useAuth();
  const wsId = currentWorkspace?.id;
  const uid = user?.id;

  // Recalcula a cada minuto (o que é «Hoje» / «Atrasada» muda com a hora).
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const query = useQuery({
    queryKey: ["tasks", wsId, "reminders", uid],
    enabled: !!wsId && !!uid,
    refetchInterval: 5 * 60_000,
    staleTime: 60_000,
    queryFn: async () => {
      const until = new Date(Date.now() + 2 * 86_400_000).toISOString();
      const { data, error } = await workspaceClient
        .from("tasks")
        .select("id, title, due_at, status, assigned_to, priority, related_type, related_id")
        .eq("workspace_id", wsId as string)
        .eq("status", "pending")
        .not("due_at", "is", null)
        .lte("due_at", until)
        .or(`assigned_to.eq.${uid},assigned_to.is.null`)
        .order("due_at", { ascending: true })
        .limit(300);
      if (error) return [] as ReminderTask[]; // o aviso é um extra: nunca parte a página
      return (data ?? []) as ReminderTask[];
    },
  });

  const tasks = useMemo(() => query.data ?? [], [query.data]);
  const summary = useMemo(() => (uid ? myTaskSummary(tasks, uid, now) : { overdue: [], today: [], total: 0 }), [tasks, uid, now]);

  return { tasks, summary, now, userId: uid, workspaceId: wsId, isLoading: query.isLoading };
}
