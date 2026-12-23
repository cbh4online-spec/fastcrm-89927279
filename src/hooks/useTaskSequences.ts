import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cleanSequenceVariants } from "@/lib/tasks/sequenceVariants";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useAuth } from "@/contexts/AuthContext";
import type { Database } from "@/integrations/supabase/types";
import { sequenceDraftSchema, sequenceErrorMessage, type SequenceDraft } from "@/lib/tasks/taskSequenceEditor";
import { toast } from "sonner";
import { invalidateTaskQueries, isPermissionError } from "@/lib/tasks/taskSequence";

type WorkspaceClient = ReturnType<typeof useWorkspaceInstance>["workspaceClient"];

/** Leitura única das sequências e passos de um workspace (inclui inativas e arquivadas). */
export async function fetchTaskSequences(client: WorkspaceClient, workspaceId: string): Promise<TaskSequencesData> {
  async function sequencesPage() {
    const rows: TaskSequence[] = [];
    for (let offset = 0; ; offset += 500) {
      const result = await client.from("task_sequences").select(sequenceColumns).eq("workspace_id", workspaceId).order("name").order("id").range(offset, offset + 499);
      if (result.error) throw result.error;
      rows.push(...(result.data ?? []));
      if ((result.data?.length ?? 0) < 500) return rows;
    }
  }
  async function stepsPage() {
    const rows: TaskSequenceStep[] = [];
    for (let offset = 0; ; offset += 500) {
      const result = await client.from("task_sequence_steps").select(stepColumns).eq("workspace_id", workspaceId).order("position").order("id").range(offset, offset + 499);
      if (result.error) throw result.error;
      rows.push(...(result.data ?? []));
      if ((result.data?.length ?? 0) < 500) return rows;
    }
  }
  const [sequences, steps] = await Promise.all([
    sequencesPage(), stepsPage(),
  ]);
  return { sequences, steps };
}

export const taskSequencesQueryKey = (workspaceId: string | null | undefined) => ["task-sequences", workspaceId];

export type TaskSequence = Pick<Database["public"]["Tables"]["task_sequences"]["Row"], "id" | "workspace_id" | "name" | "description" | "is_active" | "archived_at">;
export type TaskSequenceStep = Pick<Database["public"]["Tables"]["task_sequence_steps"]["Row"], "id" | "workspace_id" | "sequence_id" | "position" | "channel" | "title_template" | "description_template" | "delay_days" | "due_time" | "priority" | "message_subject" | "message_body" | "message_variants" | "send_mode" | "whatsapp_template_name" | "whatsapp_template_language">;
export interface TaskSequencesData { sequences: TaskSequence[]; steps: TaskSequenceStep[] }
const sequenceColumns = "id,workspace_id,name,description,is_active,archived_at";
const stepColumns = "id,workspace_id,sequence_id,position,channel,title_template,description_template,delay_days,due_time,priority,message_subject,message_body,message_variants,send_mode,whatsapp_template_name,whatsapp_template_language";

export class SequenceSaveError extends Error {
  constructor(public override cause: unknown, public draft: SequenceDraft) { super(sequenceErrorMessage(cause, true)); }
}

export function useTaskSequences() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading: instanceLoading, error: instanceError } = useWorkspaceInstance();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const workspaceId = currentWorkspace?.id;
  const queryKey = ["task-sequences", workspaceId];
  const query = useQuery({
    queryKey,
    enabled: Boolean(workspaceId) && !instanceLoading,
    queryFn: async (): Promise<TaskSequencesData> => {
      if (!workspaceId) throw new Error("Workspace indisponível");
      if (instanceError) throw new Error(instanceError);
      return fetchTaskSequences(workspaceClient, workspaceId);
    },
  });

  const changeState = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Pick<Partial<TaskSequence>, "is_active" | "archived_at"> }) => {
      if (!workspaceId || instanceLoading || instanceError) throw new Error("Workspace indisponível");
      const result = await workspaceClient.from("task_sequences").update(updates).eq("workspace_id", workspaceId).eq("id", id).select(sequenceColumns).single();
      if (result.error) throw result.error;
      return result.data;
    },
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TaskSequencesData>(queryKey);
      if (previous) queryClient.setQueryData<TaskSequencesData>(queryKey, { ...previous, sequences: previous.sequences.map((row) => row.id === id ? { ...row, ...updates } : row) });
      return { previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      toast.error("Não foi possível alterar o estado. Tente novamente.");
    },
    onSuccess: (_result, { updates }) => {
      if (updates.is_active !== undefined && updates.archived_at === undefined) toast.success(updates.is_active ? "Sequência ativada." : "Sequência desativada.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const save = useMutation({
    mutationFn: async (draft: SequenceDraft) => {
      const recovered: SequenceDraft = { ...draft, steps: draft.steps.map((step) => ({ ...step })) };
      try {
        if (!workspaceId || !user || instanceLoading || instanceError) throw new Error("Workspace indisponível");
        const parsed = sequenceDraftSchema.parse({ ...draft, steps: draft.steps.map((s, index) => ({ ...s, delay_days: index === 0 ? 0 : s.delay_days })) });
        const fields = { name: parsed.name, description: parsed.description.trim() || null };
        if (recovered.id) {
          const result = await workspaceClient.from("task_sequences").update(fields).eq("workspace_id", workspaceId).eq("id", recovered.id).select("id").single();
          if (result.error) throw result.error;
        } else {
          const result = await workspaceClient.from("task_sequences").insert({ ...fields, workspace_id: workspaceId, created_by: user.id, is_active: false }).select("id").single();
          if (result.error) throw result.error;
          recovered.id = result.data.id;
        }
        const sequenceId = recovered.id;
        if (!sequenceId) throw new Error("Sequência indisponível");
        const existing = await workspaceClient.from("task_sequence_steps").select(stepColumns).eq("workspace_id", workspaceId).eq("sequence_id", sequenceId);
        if (existing.error) throw existing.error;
        const previous = existing.data ?? [];
        const wanted = new Set(recovered.steps.flatMap((s) => s.id ? [s.id] : []));
        const removed = previous.filter((step) => !wanted.has(step.id));
        if (removed.length) {
          const result = await workspaceClient.from("task_sequence_steps").delete().eq("workspace_id", workspaceId).eq("sequence_id", sequenceId).in("id", removed.map((s) => s.id)).select("id");
          if (result.error) throw result.error;
          if (result.data?.length !== removed.length) throw { code: "42501" };
        }
        let position = Math.max(0, ...previous.map((s) => s.position));
        for (const [index, step] of recovered.steps.entries()) {
          const validated = parsed.steps[index];
          if (!validated) throw new Error("Passo inválido");
          const values = { channel: validated.channel, title_template: validated.title_template, delay_days: validated.delay_days, due_time: validated.due_time, priority: validated.priority, description_template: validated.description_template.trim() || null, message_subject: validated.message_subject || null, message_body: validated.message_body || null, message_variants: validated.channel === "whatsapp" ? cleanSequenceVariants(validated.message_variants) : [], send_mode: validated.send_mode, whatsapp_template_name: validated.whatsapp_template_name.trim() || null, whatsapp_template_language: validated.whatsapp_template_language.trim() || null };
          if (step.id) {
            const before = previous.find((row) => row.id === step.id);
            const changed = !before || Object.entries(values).some(([key, value]) => {
              const old = before[key as keyof TaskSequenceStep];
              if (key === "due_time") return String(old).slice(0, 5) !== value;
              // Listas (variações) comparam-se pelo conteúdo: duas listas iguais são objetos diferentes.
              return Array.isArray(value) ? JSON.stringify(old ?? []) !== JSON.stringify(value) : old !== value;
            });
            if (changed) {
              const result = await workspaceClient.from("task_sequence_steps").update(values).eq("workspace_id", workspaceId).eq("sequence_id", sequenceId).eq("id", step.id).select("id").single();
              if (result.error) throw result.error;
            }
          } else {
            position += 1;
            const result = await workspaceClient.from("task_sequence_steps").insert({ ...values, workspace_id: workspaceId, sequence_id: sequenceId, position }).select("id").single();
            if (result.error) throw result.error;
            step.id = result.data.id;
          }
        }
        const ids = recovered.steps.flatMap((s) => s.id ? [s.id] : []);
        const previousIds = previous.slice().sort((a, b) => a.position - b.position).map((step) => step.id);
        if (JSON.stringify(ids) !== JSON.stringify(previousIds)) {
          const result = await workspaceClient.rpc("task_sequence_reorder_steps", { p_workspace_id: workspaceId, p_sequence_id: sequenceId, p_step_ids: ids });
          if (result.error) throw result.error;
        }
        return recovered;
      } catch (error) { throw new SequenceSaveError(error, recovered); }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  return { ...query, isLoading: instanceLoading || query.isPending, workspaceId, changeState, save };
}
/** Só leitura: usada pelas etiquetas e pelas mensagens (mesma chave, uma leitura por workspace). */
export function useTaskSequencesData() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading: instanceLoading } = useWorkspaceInstance();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: taskSequencesQueryKey(workspaceId),
    enabled: Boolean(workspaceId) && !instanceLoading,
    staleTime: 60_000,
    queryFn: () => fetchTaskSequences(workspaceClient, workspaceId as string),
  });
}

export interface StopTaskSequenceInput { relatedType: string; relatedId: string; sequenceId: string; sequenceName: string; silent?: boolean | undefined }

/** Única mutação para parar uma sequência num registo (RPC `task_sequence_stop`, nunca com sequência NULL). */
export function useStopTaskSequence() {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const queryClient = useQueryClient();
  const workspaceId = currentWorkspace?.id;
  return useMutation({
    mutationFn: async (input: StopTaskSequenceInput) => {
      if (!workspaceId) throw new Error("Workspace indisponível");
      const { data, error } = await workspaceClient.rpc("task_sequence_stop", {
        p_workspace_id: workspaceId,
        p_related_type: input.relatedType,
        p_related_id: input.relatedId,
        p_sequence_id: input.sequenceId,
      });
      if (error) throw error;
      return data as number;
    },
    onSuccess: (_count, input) => {
      if (!input.silent) toast.success(`Sequência «${input.sequenceName}» parada.`);
      invalidateTaskQueries(queryClient, workspaceId);
    },
    onError: (error, input) => {
      if (input.silent) return;
      toast.error(isPermissionError(error) ? "Não tem permissão para esta ação." : "Não foi possível parar a sequência. Tente novamente.");
    },
  });
}
