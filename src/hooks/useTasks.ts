import type { TaskPriority } from "@/types/taskTemplate";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useAuth } from "@/contexts/AuthContext";
import { emitKernelEvent } from "@/lib/kernelEmitter";
import { useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";
import { announceSequenceCompletion, invalidateTaskQueries, OPEN_TASK_EVENT, type CompletionNotice, type SuccessorTask } from "@/lib/tasks/taskSequence";
import { taskDueYmd } from "@/lib/tasks/taskDue";
import { fetchTaskSequences, taskSequencesQueryKey } from "@/hooks/useTaskSequences";

/** «cancelled» só é escrito pelo servidor (sequência parada); as listas mostram pendentes e concluídas. */
export type TaskStatus = "pending" | "done" | "cancelled";
export type TaskRelatedType = "lead" | "contact" | "company" | "opportunity";

export interface Task {
  id: string;
  workspace_id: string;
  related_type: TaskRelatedType;
  related_id: string;
  title: string;
  due_at: string | null;
  assigned_to: string | null;
  status: TaskStatus;
  /** Importância: "high" | "medium" | "low" (vazio conta como Média, ver lib/tasks/taskPriority.ts). */
  priority?: TaskPriority | null | undefined;
  created_at: string;
  updated_at: string;
  sequence_id?: string | null | undefined;
  sequence_step_id?: string | null | undefined;
  chained_from_task_id?: string | null | undefined;
  sequence_stopped_at?: string | null | undefined;
  sequence_enrollment_id?: string | null | undefined;
  description?: string | null | undefined;
}

/** Tarefa devolvida ao concluir: inclui o resultado da sequência quando a tarefa pertence a uma. */
export type CompletedTask = Task & { sequenceResult?: { notice: CompletionNotice; successor: SuccessorTask | null } | undefined };

export interface CreateTaskInput {
  related_type?: TaskRelatedType | undefined;
  related_id?: string | undefined;
  title: string;
  due_at?: string | undefined;
  assigned_to?: string | undefined;
  status?: TaskStatus | undefined;
  priority?: TaskPriority | undefined;
}

export interface UpdateTaskInput extends Partial<Omit<CreateTaskInput, "related_type" | "related_id">> {
  id: string;
  /** Não mostrar o aviso de sequência (quem chama mostra uma mensagem própria). */
  suppressSequenceNotice?: boolean | undefined;
}

/**
 * Mensagem comum ao concluir uma tarefa de sequência (Lista, Agenda, Kanban, Foco de hoje,
 * tarefas da lead, «Próximo passo» e Alertas passam todos por aqui).
 */
function useSequenceCompletion() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const workspaceId = currentWorkspace?.id;

  return async (task: Task, silent = false) => {
    if (!task.sequence_id || !workspaceId) return undefined;
    return announceSequenceCompletion({
      task,
      readSuccessor: async (completedId) => {
        const { data, error } = await workspaceClient
          .from("tasks")
          .select("id,title,due_at")
          .eq("workspace_id", workspaceId)
          .eq("chained_from_task_id", completedId)
          .limit(1)
          .maybeSingle();
        if (error) throw error;
        return (data as SuccessorTask | null) ?? null;
      },
      loadSequences: () => queryClient.ensureQueryData({
        queryKey: taskSequencesQueryKey(workspaceId),
        queryFn: () => fetchTaskSequences(workspaceClient, workspaceId),
      }),
      notify: (notice, successor) => {
        if (silent) return;
        if (notice.kind === "read_failed") { toast.warning(notice.text); return; }
        if (!successor) { toast.success(notice.text); return; }
        toast.success(notice.text, {
          action: {
            label: "Ver",
            onClick: () => {
              if (window.location.pathname.startsWith("/dashboard/tasks")) {
                window.dispatchEvent(new CustomEvent(OPEN_TASK_EVENT, { detail: { taskId: successor.id } }));
              } else {
                const ymd = taskDueYmd(successor.due_at);
                navigate(ymd ? `/dashboard/tasks?vista=agenda&dia=${ymd}` : "/dashboard/tasks?vista=agenda");
              }
            },
          },
        });
      },
      invalidate: () => invalidateTaskQueries(queryClient, workspaceId),
    });
  };
}

export function useTasks(filters?: { 
  related_type?: TaskRelatedType | undefined; 
  related_id?: string | undefined;
  status?: TaskStatus | undefined;
  assigned_to?: string | undefined;
}) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useQuery({
    queryKey: ["tasks", currentWorkspace?.id, filters],
    queryFn: async () => {
      if (!currentWorkspace) return [];

      let query = workspaceClient
        .from("tasks")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .order("due_at", { ascending: true, nullsFirst: false });

      if (filters?.related_type) {
        query = query.eq("related_type", filters.related_type);
      }

      if (filters?.related_id) {
        query = query.eq("related_id", filters.related_id);
      }

      if (filters?.status) {
        query = query.eq("status", filters.status);
      }

      if (filters?.assigned_to) {
        query = query.eq("assigned_to", filters.assigned_to);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as Task[];
    },
    enabled: !!currentWorkspace,
  });
}

export function useTask(id: string | undefined) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useQuery({
    queryKey: ["task", id],
    queryFn: async () => {
      if (!id || !currentWorkspace) return null;

      const { data, error } = await workspaceClient
        .from("tasks")
        .select("*")
        .eq("id", id)
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (error) throw error;
      return data as Task | null;
    },
    enabled: !!id && !!currentWorkspace,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, mainClient } = useWorkspaceInstance();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      if (!currentWorkspace) throw new Error("No workspace selected");

      const { data, error } = await workspaceClient
        .from("tasks")
        .insert({
          workspace_id: currentWorkspace.id,
          related_type: (input.related_type || null)!,
          related_id: (input.related_id || null)!,
          title: input.title,
          due_at: input.due_at || null,
          // Sem responsável escolhido, a tarefa fica de quem a cria (avisos e relatórios por vendedor).
          // Só na base principal: os IDs de utilizador de uma instância própria podem ser outros.
          assigned_to: input.assigned_to || (workspaceClient === mainClient ? user?.id ?? null : null),
          ...(workspaceClient === mainClient && user?.id ? { created_by: user.id } : {}),
          status: input.status || "pending",
          ...(input.priority ? { priority: input.priority } : {}),
        })
        .select()
        .single();

      if (error) throw error;
      return data as Task;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", currentWorkspace?.id] });
      console.log('[TASK] CREATED', { id: data.id, title: data.title });
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'TASK.CREATED',
          entity_kind: 'task',
          entity_id: data.id,
          source_module: 'core-productivity',
          payload: { title: data.title, related_type: data.related_type, related_id: data.related_id, assigned_to: data.assigned_to, due_at: data.due_at },
        });
      }
    },
    onError: (error) => {
      console.warn('[TASK] CREATE_FAILED', { error: (error as Error).message });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const announce = useSequenceCompletion();

  return useMutation({
    mutationFn: async (input: UpdateTaskInput): Promise<CompletedTask> => {
      const { id, suppressSequenceNotice: _silent, ...updates } = input;

      const { data, error } = await workspaceClient
        .from("tasks")
        .update(updates as never)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Task;
    },
    onSuccess: async (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["task", data.id] });
      const { id, suppressSequenceNotice, ...updates } = variables;
      if (updates.status === "done" && data.sequence_id) {
        data.sequenceResult = await announce(data, suppressSequenceNotice);
      }
      const changedFields = Object.keys(updates);
      console.log('[TASK] UPDATED', { id: data.id, changed_fields: changedFields });
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'TASK.UPDATED',
          entity_kind: 'task',
          entity_id: data.id,
          source_module: 'core-productivity',
          payload: { changed_fields: changedFields },
        });
        if ('assigned_to' in updates) {
          console.log('[TASK] ASSIGNED', { id: data.id, assigned_to: data.assigned_to });
          emitKernelEvent({
            workspace_id: currentWorkspace.id,
            type: 'TASK.ASSIGNED',
            entity_kind: 'task',
            entity_id: data.id,
            source_module: 'core-productivity',
            payload: { assigned_to: data.assigned_to },
          });
        }
      }
    },
    onError: (error) => {
      console.warn('[TASK] UPDATE_FAILED', { error: (error as Error).message });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await workspaceClient.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", currentWorkspace?.id] });
    },
  });
}

export function useToggleTaskStatus() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const announce = useSequenceCompletion();

  return useMutation({
    mutationFn: async ({ id, currentStatus }: { id: string; currentStatus: TaskStatus }): Promise<CompletedTask> => {
      const newStatus: TaskStatus = currentStatus === "pending" ? "done" : "pending";
      
      const { data, error } = await workspaceClient
        .from("tasks")
        .update({ status: newStatus })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Task;
    },
    onSuccess: async (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", currentWorkspace?.id] });
      const newStatus = data.status;
      if (newStatus === "done" && data.sequence_id) {
        data.sequenceResult = await announce(data);
      }
      const eventType = newStatus === 'done' ? 'TASK.COMPLETED' : 'TASK.REOPENED';
      console.log(`[TASK] ${newStatus === 'done' ? 'COMPLETED' : 'REOPENED'}`, { id: data.id });
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: eventType,
          entity_kind: 'task',
          entity_id: data.id,
          source_module: 'core-productivity',
          payload: { previous_status: variables.currentStatus, new_status: newStatus },
        });
      }
    },
  });
}
