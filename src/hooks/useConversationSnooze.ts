import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";

/**
 * Adiar conversas depende das colunas `snoozed_until`/`snoozed_at`
 * (migração 20261207130000). Enquanto a base de dados não as tiver,
 * `useSnoozeSupport` devolve false e a Caixa de Entrada não mostra a opção.
 */
export function useSnoozeSupport(): boolean {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const { data } = useQuery({
    queryKey: ["conversations-snooze-support", currentWorkspace?.id],
    enabled: !!currentWorkspace?.id,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const { error } = await workspaceClient
        .from("conversations")
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .select("snoozed_until" as any)
        .eq("workspace_id", currentWorkspace!.id)
        .limit(1);
      return !error;
    },
  });
  return data === true;
}

export function useSnoozeConversation() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    /** `until: null` retira o adiamento. */
    mutationFn: async ({ conversationId, until }: { conversationId: string; until: Date | null }) => {
      const { error } = await workspaceClient
        .from("conversations")
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .update({
          snoozed_until: until ? until.toISOString() : null,
          snoozed_at: until ? new Date().toISOString() : null,
        } as any)
        .eq("id", conversationId);
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["conversation", variables.conversationId] });
    },
  });
}
