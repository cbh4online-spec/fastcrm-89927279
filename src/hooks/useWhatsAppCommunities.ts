import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { GroupCommunity } from "@/lib/inbox/communities";

/** Comunidades do workspace e a comunidade de cada grupo (só leitura). */
export function useWhatsAppCommunities(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ["whatsapp-communities", workspaceId],
    enabled: !!workspaceId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const [c, g] = await Promise.all([
        supabase.from("whatsapp_communities").select("community_id, name").eq("workspace_id", workspaceId!).order("name"),
        supabase.from("whatsapp_community_groups").select("group_key, community_id, is_announcement").eq("workspace_id", workspaceId!).not("community_id", "is", null),
      ]);
      const communities = (c.data ?? []).map((r) => ({ id: r.community_id, name: r.name ?? "Comunidade" }));
      const names = new Map(communities.map((x) => [x.id, x.name]));
      const byGroup = new Map<string, GroupCommunity>();
      for (const r of g.data ?? []) {
        if (r.community_id) byGroup.set(r.group_key, { communityId: r.community_id, communityName: names.get(r.community_id) ?? null, isAnnouncement: r.is_announcement });
      }
      return { communities: communities.filter((x) => [...byGroup.values()].some((v) => v.communityId === x.id)), byGroup };
    },
  });
}
