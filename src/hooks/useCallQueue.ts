import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useUpdateTask, useCreateTask, type Task } from "@/hooks/useTasks";
import {
  useStopTaskSequence,
  useTaskSequencesData,
} from "@/hooks/useTaskSequences";
import {
  invalidateTaskQueries,
  isRunningSequenceTask,
} from "@/lib/tasks/taskSequence";
import {
  CALL_RESULT_LABEL,
  callPriority,
  callResultEffects,
  isCallTask,
  isCallableLead,
  isDueTodayOrOverdue,
  nextBusinessDayAt,
  sortCallRows,
  type CallLeadLike,
  type CallPriority,
  type CallResult,
} from "@/lib/tasks/callQueue";

export interface CallQueueLead extends CallLeadLike {
  first_contacted_at: string | null;
  last_contact_at: string | null;
  source: string | null;
  assigned_to: string | null;
}

export interface CallQueueRow {
  task: Task;
  lead: CallQueueLead;
  priority: CallPriority;
  inSequence: boolean;
  sequenceName: string | null;
  stepNumber: number | null;
  stepTotal: number | null;
}

const LEAD_COLUMNS =
  "id,name,phone,tags,status,archived_at,contact_paused,first_contacted_at,last_contact_at,source,assigned_to";
const PAGE = 1000;
const LEAD_CHUNK = 100;

export const callQueueQueryKey = (workspaceId: string | null | undefined) => [
  "tasks",
  workspaceId,
  "call-queue",
];

/**
 * Lista de chamadas: tarefas pendentes de leads, de hoje ou em atraso, que são chamadas
 * (passo de sequência com canal «call» ou tarefa manual com título de chamada), sem leads bloqueadas.
 * A chave fica debaixo de ["tasks", ws] para que todas as invalidações de tarefas a atualizem.
 */
export function useCallQueue() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading: instanceLoading } =
    useWorkspaceInstance();
  const { data: sequences, isLoading: sequencesLoading } =
    useTaskSequencesData();
  const workspaceId = currentWorkspace?.id;

  return useQuery({
    queryKey: [...callQueueQueryKey(workspaceId), Boolean(sequences)],
    enabled: Boolean(workspaceId) && !instanceLoading && !sequencesLoading,
    queryFn: async (): Promise<CallQueueRow[]> => {
      const now = new Date();
      // Margem de 2 dias para cobrir o fim do dia em Lisboa; o filtro exato é feito por isDueTodayOrOverdue.
      const upper = new Date(now.getTime() + 2 * 86_400_000).toISOString();
      const tasks: Task[] = [];
      for (let offset = 0; ; offset += PAGE) {
        const { data, error } = await workspaceClient
          .from("tasks")
          .select("*")
          .eq("workspace_id", workspaceId as string)
          .eq("related_type", "lead")
          .eq("status", "pending")
          .not("due_at", "is", null)
          .lte("due_at", upper)
          .order("due_at", { ascending: true })
          .order("id", { ascending: true })
          .range(offset, offset + PAGE - 1);
        if (error) throw error;
        tasks.push(...((data ?? []) as Task[]));
        if ((data?.length ?? 0) < PAGE) break;
      }

      const steps = sequences?.steps ?? [];
      const channelOf = (stepId: string) =>
        steps.find((s) => s.id === stepId)?.channel;
      const calls = tasks.filter(
        (t) => isCallTask(t, channelOf) && isDueTodayOrOverdue(t, now),
      );
      if (calls.length === 0) return [];

      const leadIds = [...new Set(calls.map((t) => t.related_id))];
      const leads = new Map<string, CallQueueLead>();
      for (let i = 0; i < leadIds.length; i += LEAD_CHUNK) {
        const { data, error } = await workspaceClient
          .from("leads")
          .select(LEAD_COLUMNS)
          .eq("workspace_id", workspaceId as string)
          .in("id", leadIds.slice(i, i + LEAD_CHUNK));
        if (error) throw error;
        for (const lead of (data ?? []) as unknown as CallQueueLead[])
          leads.set(lead.id, lead);
      }

      // Uma linha por lead: a tarefa de chamada mais antiga.
      const seen = new Set<string>();
      const rows: CallQueueRow[] = [];
      for (const task of calls) {
        const lead = leads.get(task.related_id);
        if (!lead || seen.has(lead.id) || !isCallableLead(lead)) continue;
        seen.add(lead.id);
        const sequence = task.sequence_id
          ? sequences?.sequences.find((s) => s.id === task.sequence_id)
          : undefined;
        const seqSteps = task.sequence_id
          ? steps
              .filter((s) => s.sequence_id === task.sequence_id)
              .sort((a, b) => a.position - b.position)
          : [];
        const index = task.sequence_step_id
          ? seqSteps.findIndex((s) => s.id === task.sequence_step_id)
          : -1;
        rows.push({
          task,
          lead,
          priority: callPriority(lead, task),
          inSequence: isRunningSequenceTask(task),
          sequenceName: sequence?.name ?? null,
          stepNumber: index >= 0 ? index + 1 : null,
          stepTotal: seqSteps.length || null,
        });
      }
      return sortCallRows(rows);
    },
  });
}

export interface RegisterCallInput {
  row: CallQueueRow;
  result: CallResult;
  note?: string | undefined;
  /** Obrigatório para «Ligar de novo» e «Não atendeu» fora de sequência. */
  rescheduleAt?: Date | undefined;
}

/**
 * Regista o resultado de uma chamada pelos mesmos caminhos da faixa «Próximo passo»:
 * parar a sequência (antes de concluir), pausa de contacto, nota na lead, tarefa concluída e estado da lead.
 */
export function useRegisterCallResult() {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const qc = useQueryClient();
  const updateTask = useUpdateTask();
  const createTask = useCreateTask();
  const stopSequence = useStopTaskSequence();
  const workspaceId = currentWorkspace?.id;

  return async ({
    row,
    result,
    note,
    rescheduleAt,
  }: RegisterCallInput): Promise<{ openBooking: boolean; message: string }> => {
    if (!workspaceId || !user?.id)
      throw new Error("Sessão ou workspace indisponível");
    const { task, lead } = row;
    const fx = callResultEffects(result, row.inSequence);
    if (
      fx.reschedule &&
      (!rescheduleAt || Number.isNaN(rescheduleAt.getTime()))
    )
      throw new Error("Escolha um dia e uma hora válidos");

    if (fx.stopSequence && task.sequence_id) {
      await stopSequence.mutateAsync({
        relatedType: "lead",
        relatedId: lead.id,
        sequenceId: task.sequence_id,
        sequenceName: row.sequenceName ?? "",
        silent: true,
      });
    }
    if (fx.contactPause) {
      const pause = await supabase.rpc("lead_apply_contact_pause", {
        p_lead_id: lead.id,
        p_reason: "not_interested",
      });
      if (pause.error)
        throw new Error(
          "Não foi possível ativar a pausa de contacto desta lead.",
        );
    }

    const noteText = `Chamada: ${CALL_RESULT_LABEL[result]}${note?.trim() ? ` — ${note.trim()}` : ""}`;
    const { error: noteError } = await supabase.from("entity_notes").insert([
      {
        workspace_id: workspaceId,
        entity_type: "lead",
        entity_id: lead.id,
        content: noteText,
        note_type: "text",
        attachments: JSON.stringify([]),
        created_by: user.id,
      },
    ]);
    if (noteError) throw noteError;
    qc.invalidateQueries({ queryKey: ["entity-notes", "lead", lead.id] });

    if (fx.reschedule && rescheduleAt) {
      await updateTask.mutateAsync({
        id: task.id,
        due_at: rescheduleAt.toISOString(),
      });
    } else if (fx.completeTask) {
      await updateTask.mutateAsync({
        id: task.id,
        status: "done",
        suppressSequenceNotice: fx.stopSequence,
      });
    }

    if (fx.addTag) {
      const tags = [...new Set([...(lead.tags ?? []), fx.addTag])];
      const { error } = await workspaceClient
        .from("leads")
        .update({ tags } as never)
        .eq("id", lead.id);
      if (error) throw error;
    }
    const nextStatus =
      fx.leadStatus === "completed"
        ? "completed"
        : fx.leadStatus === "in_progress" && (lead.status ?? "new") === "new"
          ? "in_progress"
          : null;
    if (nextStatus) {
      const { error } = await workspaceClient
        .from("leads")
        .update({ status: nextStatus } as never)
        .eq("id", lead.id);
      if (error) throw error;
      qc.invalidateQueries({ queryKey: ["leads", workspaceId] });
    }

    let message = "Registado.";
    if (fx.followUp) {
      const dueAt = nextBusinessDayAt(new Date(), 10);
      await createTask.mutateAsync({
        related_type: "lead",
        related_id: lead.id,
        title: `Seguimento após chamada: ${lead.name.trim() || "lead"}`,
        due_at: dueAt.toISOString(),
        assigned_to: lead.assigned_to || user.id,
      });
      message = `Registado. Seguimento marcado para ${dueAt.toLocaleDateString("pt-PT", { weekday: "long", day: "2-digit", month: "2-digit" })} às 10:00.`;
    } else if (fx.stopSequence) {
      message = `Registado. A sequência «${row.sequenceName ?? ""}» foi parada.`;
    } else if (fx.reschedule && rescheduleAt) {
      message = `Registado. Chamada passada para ${rescheduleAt.toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}.`;
    }

    invalidateTaskQueries(qc, workspaceId);
    return { openBooking: fx.openBooking, message };
  };
}
