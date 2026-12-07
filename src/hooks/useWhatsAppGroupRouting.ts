import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";

export interface WhatsAppRoutingWorkspace {
  id: string;
  name: string;
}

export interface WhatsAppRoutableGroup {
  id: string;
  name: string;
}

export interface WhatsAppGroupRoute {
  instance_id: string;
  group_id: string;
  target_workspace_id: string;
}

export function useWhatsAppGroupRouting(instanceId: string | null | undefined) {
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  const workspaceId = currentWorkspace?.id;

  const query = useQuery({
    queryKey: ["whatsapp-group-routing", workspaceId, instanceId],
    enabled: !!workspaceId && !!instanceId,
    queryFn: async () => {
      const { data: connections, error: connectionsError } = await supabase
        .from("whatsapp_zapi_connections" as any)
        .select("workspace_id")
        .eq("instance_id", instanceId!);
      if (connectionsError) throw connectionsError;

      const workspaceIds = (connections ?? []).map((row: any) => row.workspace_id as string);
      if (workspaceIds.length === 0) return { workspaces: [] as WhatsAppRoutingWorkspace[], groups: [] as WhatsAppRoutableGroup[], routes: [] as WhatsAppGroupRoute[] };
      const { data: workspaceRows, error: workspacesError } = await supabase
        .from("workspaces")
        .select("id, name")
        .in("id", workspaceIds);
      if (workspacesError) throw workspacesError;
      const workspaces = (workspaceRows ?? [])
        .filter((workspace) => workspaceIds.includes(workspace.id))
        .sort((a, b) => a.name.localeCompare(b.name, "pt"));

      const [conversationsResult, routesResult] = await Promise.all([
        supabase
          .from("conversations")
          .select("external_thread_id, channel_metadata")
          .in("workspace_id", workspaceIds)
          .eq("channel", "whatsapp")
          .eq("channel_metadata->>is_group", "true")
          .is("channel_metadata->>merged_into", null),
        supabase
          .from("whatsapp_group_workspace_routes")
          .select("instance_id, group_id, target_workspace_id")
          .eq("instance_id", instanceId!),
      ]);
      if (conversationsResult.error) throw conversationsResult.error;
      if (routesResult.error) throw routesResult.error;

      const groupsById = new Map<string, WhatsAppRoutableGroup>();
      for (const conversation of conversationsResult.data ?? []) {
        const metadata = (conversation.channel_metadata ?? {}) as Record<string, unknown>;
        const id = String(metadata.group_id ?? conversation.external_thread_id ?? "").trim();
        if (!id || groupsById.has(id)) continue;
        groupsById.set(id, {
          id,
          name: typeof metadata.group_name === "string" && metadata.group_name.trim() ? metadata.group_name : id,
        });
      }
      const groups = [...groupsById.values()].sort((a, b) => a.name.localeCompare(b.name, "pt"));
      return { workspaces, groups, routes: (routesResult.data ?? []) as WhatsAppGroupRoute[] };
    },
  });

  const saveRoute = useMutation({
    mutationFn: async ({ groupId, targetWorkspaceId }: { groupId: string; targetWorkspaceId: string | null }) => {
      if (!workspaceId || !instanceId) throw new Error("Workspace ou instância em falta.");
      if (targetWorkspaceId) {
        const { error } = await supabase.rpc("set_whatsapp_group_workspace_route", {
          p_actor_workspace_id: workspaceId,
          p_instance_id: instanceId,
          p_group_id: groupId,
          p_target_workspace_id: targetWorkspaceId,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.rpc("delete_whatsapp_group_workspace_route", {
          p_actor_workspace_id: workspaceId,
          p_instance_id: instanceId,
          p_group_id: groupId,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["whatsapp-group-routing", workspaceId, instanceId] });
      toast.success("Destino do grupo atualizado.");
    },
    onError: (error: Error) => {
      toast.error(`Não foi possível atualizar o grupo: ${error.message}`);
    },
  });

  return { ...query, saveRoute };
}
