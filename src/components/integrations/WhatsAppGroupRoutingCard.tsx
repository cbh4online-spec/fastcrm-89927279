import { useMemo, useState } from "react";
import { Loader2, Search, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWhatsAppGroupRouting } from "@/hooks/useWhatsAppGroupRouting";
import { useCapability } from "@/hooks/useCapability";

interface WhatsAppGroupRoutingCardProps {
  instanceId: string | null | undefined;
}

export function WhatsAppGroupRoutingCard({ instanceId }: WhatsAppGroupRoutingCardProps) {
  const { data, isLoading, error, saveRoute, saveCommunityRoute } = useWhatsAppGroupRouting(instanceId);
  const canManage = useCapability("integrations.manage");
  const [search, setSearch] = useState("");
  const [pendingGroupId, setPendingGroupId] = useState<string | null>(null);

  const routesByGroup = useMemo(
    () => new Map((data?.routes ?? []).map((route) => [route.group_id, route.target_workspace_id])),
    [data?.routes],
  );
  const communityRoutes = useMemo(
    () => new Map((data?.communityRoutes ?? []).map((route) => [route.community_id, route.target_workspace_id])),
    [data?.communityRoutes],
  );
  const [pendingCommunityId, setPendingCommunityId] = useState<string | null>(null);
  const changeCommunityDestination = (communityId: string, value: string) => {
    setPendingCommunityId(communityId);
    saveCommunityRoute.mutate(
      { communityId, targetWorkspaceId: value === "default" ? null : value },
      { onSettled: () => setPendingCommunityId(null) },
    );
  };
  const groups = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt");
    if (!term) return data?.groups ?? [];
    return (data?.groups ?? []).filter((group) => `${group.name} ${group.id}`.toLocaleLowerCase("pt").includes(term));
  }, [data?.groups, search]);

  if (!instanceId || (!isLoading && (data?.workspaces.length ?? 0) < 2)) return null;

  const changeDestination = (groupId: string, value: string) => {
    setPendingGroupId(groupId);
    saveRoute.mutate(
      { groupId, targetWorkspaceId: value === "default" ? null : value },
      { onSettled: () => setPendingGroupId(null) },
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-muted p-2">
            <Users className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <CardTitle className="text-lg">Destino dos grupos</CardTitle>
            <CardDescription>Escolha em que workspace são guardadas as mensagens de cada grupo.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          A regra de um grupo prevalece sobre a da comunidade. Sem nenhuma, o grupo segue o workspace predefinido do webhook. A regra aplica-se às próximas mensagens e não move o histórico automaticamente.
        </p>
        {isLoading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> A carregar grupos…
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Não foi possível carregar os grupos desta instância.</p>
        ) : (
          <>
            {(data?.communities.length ?? 0) > 0 && (
              <section className="space-y-3" aria-labelledby="community-routes-title">
                <div>
                  <h3 id="community-routes-title" className="text-sm font-semibold">Comunidades</h3>
                  <p className="text-xs text-muted-foreground">Todos os grupos da comunidade, incluindo o grupo de avisos e grupos que entrem depois, vão para o workspace escolhido.</p>
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {(data?.communities ?? []).map((community) => (
                    <div key={community.id} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-center">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{community.name}</p>
                        <p className="break-all text-xs text-muted-foreground">{community.id}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Select
                          value={communityRoutes.get(community.id) ?? "default"}
                          onValueChange={(value) => changeCommunityDestination(community.id, value)}
                          disabled={!canManage || saveCommunityRoute.isPending}
                        >
                          <SelectTrigger aria-label={`Workspace da comunidade ${community.name}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="default">Predefinido do webhook</SelectItem>
                            {(data?.workspaces ?? []).map((workspace) => (
                              <SelectItem key={workspace.id} value={workspace.id}>{workspace.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {pendingCommunityId === community.id && saveCommunityRoute.isPending && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
                      </div>
                    </div>
                  ))}
                </div>
                <h3 className="pt-2 text-sm font-semibold">Grupos</h3>
              </section>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Procurar grupo por nome ou ID"
                aria-label="Procurar grupo por nome ou ID"
                className="pl-9"
              />
            </div>
            {!canManage && (
              <p className="text-sm text-muted-foreground">Apenas gestores de integrações podem alterar estes destinos.</p>
            )}
            <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {groups.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">Nenhum grupo encontrado.</p>
              ) : groups.map((group) => (
                <div key={group.id} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{group.name}</p>
                    <p className="break-all text-xs text-muted-foreground">{group.id}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={routesByGroup.get(group.id) ?? "default"}
                      onValueChange={(value) => changeDestination(group.id, value)}
                      disabled={!canManage || saveRoute.isPending}
                    >
                      <SelectTrigger aria-label={`Workspace de ${group.name}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Predefinido do webhook</SelectItem>
                        {(data?.workspaces ?? []).map((workspace) => (
                          <SelectItem key={workspace.id} value={workspace.id}>{workspace.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {pendingGroupId === group.id && saveRoute.isPending && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
