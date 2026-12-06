import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import type { Database } from "@/integrations/supabase/types";
import { invalidateTaskQueries } from "@/lib/tasks/taskSequence";

export type SequenceEnrollment = Database["public"]["Tables"]["task_sequence_enrollments"]["Row"];
export type SequenceMessageLog = Database["public"]["Tables"]["sequence_message_log"]["Row"];
export interface SequenceExecutionData { enrollments: SequenceEnrollment[]; logs: SequenceMessageLog[] }
export const sequenceExecutionKey = (ws: string | undefined, leadId: string) => ["task-sequence-execution", ws, leadId];

/** Scoped, paginated reads only: the browser never inserts or updates message logs. */
export function useTaskSequenceExecution(leadId: string) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading, error: instanceError } = useWorkspaceInstance();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: sequenceExecutionKey(workspaceId, leadId),
    enabled: Boolean(workspaceId && leadId) && !isLoading,
    queryFn: async (): Promise<SequenceExecutionData> => {
      if (!workspaceId || instanceError) throw new Error("Workspace indisponível");
      const enrollments: SequenceEnrollment[] = [];
      const logs: SequenceMessageLog[] = [];
      await Promise.all([
        (async () => {
          for (let offset = 0; ; offset += 200) {
            const r = await workspaceClient.from("task_sequence_enrollments").select("*").eq("workspace_id", workspaceId).eq("lead_id", leadId).order("created_at", { ascending: false }).order("id").range(offset, offset + 199);
            if (r.error) throw r.error;
            enrollments.push(...(r.data ?? []));
            if ((r.data?.length ?? 0) < 200) break;
          }
        })(),
        (async () => {
          for (let offset = 0; ; offset += 200) {
            const r = await workspaceClient.from("sequence_message_log").select("*").eq("workspace_id", workspaceId).eq("lead_id", leadId).order("created_at", { ascending: false }).order("id").range(offset, offset + 199);
            if (r.error) throw r.error;
            logs.push(...(r.data ?? []));
            if ((r.data?.length ?? 0) < 200) break;
          }
        })(),
      ]);
      return { enrollments, logs };
    },
  });
}

export function useChangeSequenceEnrollment(leadId: string) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const client = useQueryClient();
  const workspaceId = currentWorkspace?.id;
  const key = sequenceExecutionKey(workspaceId, leadId);
  return useMutation({
    mutationFn: async ({ enrollment, status, nextRunAt }: { enrollment: SequenceEnrollment; status: "active" | "paused"; nextRunAt: string | null }) => {
      if (!workspaceId || enrollment.workspace_id !== workspaceId || enrollment.lead_id !== leadId) throw new Error("Inscrição indisponível");
      const r = await workspaceClient.from("task_sequence_enrollments").update({ status, paused_at: status === "paused" ? new Date().toISOString() : null, next_run_at: status === "paused" ? null : nextRunAt }).eq("workspace_id", workspaceId).eq("lead_id", leadId).eq("id", enrollment.id).eq("status", enrollment.status).select("id");
      if (r.error) throw r.error;
      if (r.data?.length !== 1) throw new Error("Inscrição alterada ou sem permissão");
    },
    onMutate: async ({ enrollment, status, nextRunAt }) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<SequenceExecutionData>(key);
      if (previous) client.setQueryData<SequenceExecutionData>(key, { ...previous, enrollments: previous.enrollments.map(e => e.id === enrollment.id ? { ...e, status, next_run_at: status === "paused" ? null : nextRunAt } : e) });
      return { previous };
    },
    onError: (_error, _input, context) => { if (context?.previous) client.setQueryData(key, context.previous); },
    onSettled: () => invalidateTaskQueries(client, workspaceId),
  });
}

export function useSequenceTaskMessage(taskId: string, enabled: boolean) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading, error: instanceError } = useWorkspaceInstance();
  const workspaceId = currentWorkspace?.id;
  return useQuery({
    queryKey: ["sequence-task-message", workspaceId, taskId],
    enabled: enabled && Boolean(workspaceId) && !isLoading,
    queryFn: async () => {
      if (!workspaceId || instanceError) throw new Error("Workspace indisponible");
      const logResult = await workspaceClient.from("sequence_message_log").select("*").eq("workspace_id", workspaceId).eq("task_id", taskId).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (logResult.error) throw logResult.error;
      const log = logResult.data;
      if (!log?.lead_id) return null;
      const [leadResult, enrollmentResult] = await Promise.all([
        workspaceClient.from("leads").select("id,name,email,phone,preferred_contact_phone,company_name,assigned_to").eq("workspace_id", workspaceId).eq("id", log.lead_id).maybeSingle(),
        workspaceClient.from("task_sequence_enrollments").select("status").eq("workspace_id", workspaceId).eq("id", log.enrollment_id).maybeSingle(),
      ]);
      if (leadResult.error) throw leadResult.error;
      if (enrollmentResult.error) throw enrollmentResult.error;
      if (!leadResult.data || !enrollmentResult.data) throw new Error("Registo indisponível");
      return { log, lead: leadResult.data, enrollment: enrollmentResult.data };
    },
  });
}