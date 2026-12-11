// Encaminhamento de mensagens Z-API quando a mesma instância (instance_id)
// está ligada em vários workspaces (linhas em whatsapp_zapi_connections).
//
// A Z-API só tem um URL de webhook (?ws=<workspace>), por isso todas as
// mensagens chegam a esse workspace. Regra:
//   - grupos: usam a regra explícita de whatsapp_group_workspace_routes, se
//     existir; senão a regra da comunidade (whatsapp_community_workspace_routes);
//     sem nenhuma ficam no workspace do URL;
//   - instância usada por um só workspace: workspace do URL (sem alterações);
//   - instância partilhada, conversa 1:1: vai para o workspace que escreveu
//     por último (mensagem outbound mais recente) a esse número, entre os
//     workspaces que partilham o instance_id; sem nenhuma mensagem outbound
//     (ou sem conversa em nenhum workspace) fica no workspace do URL.
//   - empate: o workspace do URL ganha.
//   - mensagem só com LID (`@lid`, sem número): vai para o workspace cuja
//     conversa ativa tem esse LID em channel_metadata.chat_lid (a mais
//     recente); sem nenhuma, fica no workspace do URL.

// deno-lint-ignore no-explicit-any
type AdminClient = any;

export interface RoutingCandidate {
  workspaceId: string;
  /** sent_at da mensagem outbound mais recente desse workspace para o número. */
  lastOutboundAt: string | null;
}

export interface RoutingDecisionInput {
  defaultWorkspaceId: string;
  isGroup: boolean;
  /** Destino explícito do grupo; tem de partilhar a mesma instância. */
  groupTargetWorkspaceId?: string | null;
  /** Workspaces com uma linha em whatsapp_zapi_connections com o mesmo instance_id. */
  sharingWorkspaceIds: string[];
  candidates: RoutingCandidate[];
}

/** Chaves de conversa equivalentes para um telefone: só dígitos e '+' + dígitos. */
export function threadKeysForPhone(phone: string | null | undefined): string[] {
  const d = String(phone ?? "").replace(/\D/g, "");
  if (!d) return [];
  return [d, `+${d}`];
}

/** Decisão pura: devolve o workspace de destino. */
export function chooseZapiTargetWorkspace(input: RoutingDecisionInput): string {
  const { defaultWorkspaceId, isGroup, groupTargetWorkspaceId, sharingWorkspaceIds, candidates } = input;
  const allowed = new Set(sharingWorkspaceIds);
  allowed.add(defaultWorkspaceId);
  if (isGroup) {
    return groupTargetWorkspaceId && allowed.has(groupTargetWorkspaceId)
      ? groupTargetWorkspaceId
      : defaultWorkspaceId;
  }
  if (allowed.size < 2) return defaultWorkspaceId;

  let best: string | null = null;
  let bestTs = -Infinity;
  for (const c of candidates) {
    if (!c || !allowed.has(c.workspaceId) || !c.lastOutboundAt) continue;
    const ts = Date.parse(c.lastOutboundAt);
    if (!Number.isFinite(ts)) continue;
    if (
      ts > bestTs ||
      (ts === bestTs && c.workspaceId === defaultWorkspaceId)
    ) {
      best = c.workspaceId;
      bestTs = ts;
    }
  }
  return best ?? defaultWorkspaceId;
}

/** Destino da regra por comunidade para um grupo (null sem comunidade/regra ou em erro). */
export async function communityRouteTarget(admin: AdminClient, instanceId: string, groupId: string): Promise<string | null> {
  try {
    const key = String(groupId).trim().replace(/@g\.us$/i, "").replace(/-group$/i, "");
    if (!key) return null;
    const { data: memb } = await admin
      .from("whatsapp_community_groups")
      .select("community_id")
      .eq("instance_id", instanceId)
      .eq("group_key", key)
      .not("community_id", "is", null)
      .limit(1);
    const communityId = Array.isArray(memb) && memb[0] ? (memb[0].community_id as string) : null;
    if (!communityId) return null;
    const { data: cr } = await admin
      .from("whatsapp_community_workspace_routes")
      .select("target_workspace_id")
      .eq("instance_id", instanceId)
      .eq("community_id", communityId)
      .limit(1);
    return Array.isArray(cr) && cr[0] ? (cr[0].target_workspace_id as string) : null;
  } catch {
    return null;
  }
}

export interface ZapiConnRef {
  id: string;
  workspace_id: string;
  instance_id: string | null;
}

export interface ZapiRoutingResult {
  workspaceId: string;
  /** Linha de whatsapp_zapi_connections do workspace de destino. */
  connection: ZapiConnRef;
  /** Workspaces que partilham a instância (inclui sempre o do URL). */
  sharingWorkspaceIds: string[];
  rerouted: boolean;
}

/**
 * Lookups na BD + decisão. Qualquer erro devolve o workspace do URL
 * (comportamento anterior). Para instâncias de um só workspace faz apenas
 * uma leitura a whatsapp_zapi_connections e devolve o workspace do URL.
 */
export async function resolveZapiTargetWorkspace(
  admin: AdminClient,
  params: {
    defaultConnection: ZapiConnRef;
    isGroup: boolean;
    groupId?: string | null;
    phoneDigits: string;
    /** LID sem sufixo, usado só quando não há número. */
    chatLid?: string | null;
  },
): Promise<ZapiRoutingResult> {
  const { defaultConnection, isGroup, phoneDigits } = params;
  const groupId = params.groupId ?? null;
  const chatLid = params.chatLid ?? null;
  const defaultWs = defaultConnection.workspace_id;
  const fallback: ZapiRoutingResult = {
    workspaceId: defaultWs,
    connection: defaultConnection,
    sharingWorkspaceIds: [defaultWs],
    rerouted: false,
  };

  const instanceId = defaultConnection.instance_id;
  if (!instanceId) return fallback;

  try {
    const { data: conns, error: connErr } = await admin
      .from("whatsapp_zapi_connections")
      .select("id, workspace_id, instance_id")
      .eq("instance_id", instanceId);
    if (connErr || !Array.isArray(conns)) return fallback;

    const sharing = (conns as ZapiConnRef[]).filter((c) => c.workspace_id !== defaultWs);
    if (sharing.length === 0) return fallback;

    const sharingWorkspaceIds = [defaultWs, ...sharing.map((c) => c.workspace_id)];
    const sharedFallback: ZapiRoutingResult = { ...fallback, sharingWorkspaceIds };

    if (isGroup) {
      let groupTargetWorkspaceId: string | null = null;
      if (groupId) {
        const { data: routes, error: routeErr } = await admin
          .from("whatsapp_group_workspace_routes")
          .select("target_workspace_id")
          .eq("instance_id", instanceId)
          .eq("group_id", groupId)
          .limit(1);
        if (!routeErr && Array.isArray(routes) && routes[0]) {
          groupTargetWorkspaceId = routes[0].target_workspace_id as string;
        }
        // Sem regra do grupo: regra da comunidade a que o grupo pertence.
        if (!groupTargetWorkspaceId) {
          groupTargetWorkspaceId = await communityRouteTarget(admin, instanceId, groupId);
        }
      }
      const target = chooseZapiTargetWorkspace({
        defaultWorkspaceId: defaultWs,
        isGroup,
        groupTargetWorkspaceId,
        sharingWorkspaceIds,
        candidates: [],
      });
      if (target === defaultWs) return sharedFallback;
      const targetConn = sharing.find((c) => c.workspace_id === target);
      if (!targetConn) return sharedFallback;
      return { workspaceId: target, connection: targetConn, sharingWorkspaceIds, rerouted: true };
    }

    const keys = threadKeysForPhone(phoneDigits);
    if (keys.length === 0) {
      if (!chatLid) return sharedFallback;
      const { data: lidConvs, error: lidErr } = await admin
        .from("conversations")
        .select("workspace_id")
        .in("workspace_id", sharingWorkspaceIds)
        .eq("channel", "whatsapp")
        .eq("channel_metadata->>chat_lid", chatLid)
        .is("channel_metadata->>merged_into", null)
        .order("last_message_at", { ascending: false, nullsFirst: false })
        .limit(1);
      const lidWs = !lidErr && Array.isArray(lidConvs) && lidConvs[0] ? (lidConvs[0].workspace_id as string) : null;
      if (!lidWs || lidWs === defaultWs) return sharedFallback;
      const lidConn = sharing.find((c) => c.workspace_id === lidWs);
      if (!lidConn) return sharedFallback;
      return { workspaceId: lidWs, connection: lidConn, sharingWorkspaceIds, rerouted: true };
    }

    const { data: convs, error: convErr } = await admin
      .from("conversations")
      .select("id, workspace_id")
      .in("workspace_id", sharingWorkspaceIds)
      .eq("channel", "whatsapp")
      .in("external_thread_id", keys);
    if (convErr || !Array.isArray(convs) || convs.length === 0) return sharedFallback;

    const convsByWs = new Map<string, string[]>();
    for (const c of convs as { id: string; workspace_id: string }[]) {
      const list = convsByWs.get(c.workspace_id) ?? [];
      list.push(c.id);
      convsByWs.set(c.workspace_id, list);
    }

    const candidates: RoutingCandidate[] = await Promise.all(
      [...convsByWs.entries()].map(async ([ws, convIds]) => {
        const { data: last } = await admin
          .from("messages")
          .select("sent_at")
          .eq("workspace_id", ws)
          .in("conversation_id", convIds)
          .eq("direction", "outbound")
          .order("sent_at", { ascending: false })
          .limit(1);
        const row = Array.isArray(last) ? last[0] : null;
        return { workspaceId: ws, lastOutboundAt: (row?.sent_at as string) ?? null };
      }),
    );

    const target = chooseZapiTargetWorkspace({
      defaultWorkspaceId: defaultWs,
      isGroup,
      sharingWorkspaceIds,
      candidates,
    });
    if (target === defaultWs) return sharedFallback;

    const targetConn = sharing.find((c) => c.workspace_id === target);
    if (!targetConn) return sharedFallback;
    return { workspaceId: target, connection: targetConn, sharingWorkspaceIds, rerouted: true };
  } catch (e) {
    console.warn(`[zapi-routing] fallback to url workspace: ${(e as Error).message}`);
    return fallback;
  }
}
