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

export interface WhatsAppRoutableCommunity {
  id: string;
  name: string;
}

export interface WhatsAppCommunityRoute {
  community_id: string;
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
      if (workspaceIds.length === 0) return { workspaces: [] as WhatsAppRoutingWorkspace[], groups: [] as WhatsAppRoutableGroup[], routes: [] as WhatsAppGroupRoute[], communities: [] as WhatsAppRoutableCommunity[], communityRoutes: [] as WhatsAppCommunityRoute[] };
      const { data: workspaceRows, error: workspacesError } = await supabase
        .from("workspaces")
        .select("id, name")
        .in("id", workspaceIds);
      if (workspacesError) throw workspacesError;
      const workspaces = (workspaceRows ?? [])
        .filter((workspace) => workspaceIds.includes(workspace.id))
        .sort((a, b) => a.name.localeCompare(b.name, "pt"));

      const [conversationsResult, routesResult, communitiesResult, communityRoutesResult] = await Promise.all([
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
        supabase
          .from("whatsapp_communities")
          .select("community_id, name")
          .eq("instance_id", instanceId!)
          .in("workspace_id", workspaceIds),
        supabase
          .from("whatsapp_community_workspace_routes")
          .select("community_id, target_workspace_id")
          .eq("instance_id", instanceId!),
      ]);
      if (communitiesResult.error) throw communitiesResult.error;
      if (communityRoutesResult.error) throw communityRoutesResult.error;
      const communitiesById = new Map<string, WhatsAppRoutableCommunity>();
      for (const row of communitiesResult.data ?? []) {
        if (!communitiesById.has(row.community_id)) {
          communitiesById.set(row.community_id, { id: row.community_id, name: row.name?.trim() || row.community_id });
        }
      }
      const communities = [...communitiesById.values()].sort((a, b) => a.name.localeCompare(b.name, "pt"));
      if (conversationsResult.error) throw conversationsResult.error;
      if (routesResult.error) throw routesResult.error;

      const groupsById = new Map<string, WhatsAppRoutableGroup>();
      for (const conversation of conversationsResult.data ?? []) {
        const metadata = (conversation.channel_metadata ?? {}) as Record<string, unknown>;
        const id = String(metadata["group_id"] ?? conversation.external_thread_id ?? "").trim();
        if (!id || groupsById.has(id)) continue;
        groupsById.set(id, {
          id,
          name: typeof metadata["group_name"] === "string" && metadata["group_name"].trim() ? metadata["group_name"] : id,
        });
      }
      const groups = [...groupsById.values()].sort((a, b) => a.name.localeCompare(b.name, "pt"));
      return { workspaces, groups, routes: (routesResult.data ?? []) as WhatsAppGroupRoute[], communities, communityRoutes: (communityRoutesResult.data ?? []) as WhatsAppCommunityRoute[] };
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

  const saveCommunityRoute = useMutation({
    mutationFn: async ({ communityId, targetWorkspaceId }: { communityId: string; targetWorkspaceId: string | null }) => {
      if (!workspaceId || !instanceId) throw new Error("Workspace ou instância em falta.");
      const { error } = targetWorkspaceId
        ? await supabase.rpc("set_whatsapp_community_workspace_route", {
            p_actor_workspace_id: workspaceId,
            p_instance_id: instanceId,
            p_community_id: communityId,
            p_target_workspace_id: targetWorkspaceId,
          })
        : await supabase.rpc("delete_whatsapp_community_workspace_route", {
            p_actor_workspace_id: workspaceId,
            p_instance_id: instanceId,
            p_community_id: communityId,
          });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["whatsapp-group-routing", workspaceId, instanceId] });
      toast.success("Destino da comunidade atualizado.");
    },
    onError: (error: Error) => {
      toast.error(`Não foi possível atualizar a comunidade: ${error.message}`);
    },
  });

  return { ...query, saveRoute, saveCommunityRoute };
}
