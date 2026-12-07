// Comunidades do WhatsApp (Z-API), só leitura: GET /communities e
// GET /communities-metadata/{id}. Nunca cria nem altera nada na Z-API.
import { zapiCall, safeJson, type ZapiCredentials } from './zapi.ts';

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Chave estável do grupo: o ID sem o sufixo "-group" / "@g.us". */
export function communityGroupKey(id: unknown): string | null {
  const s = str(id);
  if (!s) return null;
  return s.replace(/@g\.us$/i, '').replace(/-group$/i, '') || null;
}

export interface ParsedCommunity {
  communityId: string;
  name: string | null;
  description: string | null;
  groups: { key: string; name: string | null; isAnnouncement: boolean }[];
}

export function parseCommunityList(data: unknown): { id: string; name: string | null }[] {
  const arr = Array.isArray(data) ? data : Array.isArray((data as Raw)?.communities) ? (data as Raw).communities as unknown[] : [];
  const out: { id: string; name: string | null }[] = [];
  for (const c of arr) {
    const r = (c ?? {}) as Raw;
    const id = str(r.id) ?? str(r.communityId) ?? str(r.phone);
    if (id) out.push({ id, name: str(r.name) ?? str(r.subject) });
  }
  return out;
}

export function parseCommunityMetadata(id: string, data: unknown): ParsedCommunity {
  const r = (data ?? {}) as Raw;
  const subs = Array.isArray(r.subGroups) ? r.subGroups : Array.isArray(r.groups) ? r.groups : [];
  const groups: ParsedCommunity['groups'] = [];
  for (const g of subs as unknown[]) {
    const gr = (g ?? {}) as Raw;
    const key = communityGroupKey(gr.phone ?? gr.id ?? gr.groupId);
    if (!key) continue;
    groups.push({
      key,
      name: str(gr.name) ?? str(gr.subject),
      isAnnouncement: gr.isGroupAnnouncement === true || gr.isAnnouncement === true || gr.announcement === true,
    });
  }
  return { communityId: str(r.id) ?? id, name: str(r.name) ?? str(r.subject), description: str(r.description), groups };
}

const MIN_INTERVAL_MS = 10 * 60 * 1000;

/**
 * Lê as comunidades de uma ligação Z-API e guarda-as no workspace da ligação,
 * ou no workspace de destino quando o grupo tem regra de encaminhamento
 * (a comunidade acompanha o grupo).
 */
// deno-lint-ignore no-explicit-any
export async function syncConnectionCommunities(admin: any, connectionId: string, opts: { force?: boolean; checkGroupKey?: string } = {}) {
  const { data: conn } = await admin.from('whatsapp_zapi_connections')
    .select('workspace_id, instance_id, instance_token, client_token, status').eq('id', connectionId).maybeSingle();
  if (!conn || conn.status !== 'connected' || !conn.instance_id) return { skipped: 'not_connected' };

  if (!opts.force) {
    const { data: st } = await admin.from('whatsapp_community_sync_state').select('synced_at').eq('instance_id', conn.instance_id).maybeSingle();
    if (st && Date.now() - new Date(st.synced_at).getTime() < MIN_INTERVAL_MS) return { skipped: 'recent' };
  }
  await admin.from('whatsapp_community_sync_state').upsert({ instance_id: conn.instance_id, synced_at: new Date().toISOString(), last_error: null });

  const creds: ZapiCredentials = { instanceId: conn.instance_id, instanceToken: conn.instance_token, clientToken: conn.client_token };
  const list: { id: string; name: string | null }[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await zapiCall(creds, `/communities?page=${page}&pageSize=50`, { method: 'GET' });
    const data = await safeJson(res);
    if (!res.ok) {
      await admin.from('whatsapp_community_sync_state').update({ last_error: `communities ${res.status}` }).eq('instance_id', conn.instance_id);
      if (page === 1) return { error: `communities_${res.status}` };
      break;
    }
    const batch = parseCommunityList(data);
    list.push(...batch);
    if (batch.length < 50) break;
  }

  const { data: routes } = await admin.from('whatsapp_group_workspace_routes')
    .select('group_id, target_workspace_id').eq('instance_id', conn.instance_id);
  const routeByKey = new Map<string, string>();
  for (const r of routes ?? []) { const k = communityGroupKey(r.group_id); if (k) routeByKey.set(k, r.target_workspace_id); }
  const { data: commRoutes } = await admin.from('whatsapp_community_workspace_routes')
    .select('community_id, target_workspace_id').eq('instance_id', conn.instance_id);
  const commRoute = new Map<string, string>();
  for (const r of commRoutes ?? []) commRoute.set(String(r.community_id), r.target_workspace_id);
  const { data: sharingConns } = await admin.from('whatsapp_zapi_connections')
    .select('workspace_id').eq('instance_id', conn.instance_id);
  const sharingWs = [...new Set<string>([conn.workspace_id, ...(sharingConns ?? []).map((c: { workspace_id: string }) => c.workspace_id)])];

  const now = new Date().toISOString();
  let groupsSaved = 0;
  const seen = new Set<string>();
  for (const c of list) {
    const res = await zapiCall(creds, `/communities-metadata/${encodeURIComponent(c.id)}`, { method: 'GET' });
    if (!res.ok) continue;
    const meta = parseCommunityMetadata(c.id, await safeJson(res));
    const name = meta.name ?? c.name;
    const commTarget = commRoute.get(meta.communityId) ?? null;
    const groupWs = (key: string) => routeByKey.get(key) ?? commTarget ?? conn.workspace_id;
    const targets = new Set<string>([commTarget ?? conn.workspace_id]);
    for (const g of meta.groups) targets.add(groupWs(g.key));
    const staleWs = sharingWs.filter((w) => !targets.has(w));
    if (commTarget && staleWs.length) {
      // A comunidade pertence ao workspace da regra: retira cópias noutros workspaces da instância.
      await admin.from('whatsapp_communities').delete().eq('community_id', meta.communityId).in('workspace_id', staleWs);
    }
    for (const ws of targets) {
      await admin.from('whatsapp_communities').upsert({
        workspace_id: ws, instance_id: conn.instance_id, community_id: meta.communityId,
        name, description: meta.description, synced_at: now,
      }, { onConflict: 'workspace_id,community_id' });
    }
    for (const g of meta.groups) {
      seen.add(g.key);
      const ws = groupWs(g.key);
      const { error } = await admin.from('whatsapp_community_groups').upsert({
        workspace_id: ws, instance_id: conn.instance_id, group_key: g.key, community_id: meta.communityId,
        group_name: g.name, is_announcement: g.isAnnouncement, checked_at: now,
      }, { onConflict: 'workspace_id,group_key' });
      if (!error) groupsSaved++;
      // Se o grupo foi encaminhado, retira a associação antiga no workspace da ligação.
      const others = sharingWs.filter((w) => w !== ws);
      if (others.length) {
        await admin.from('whatsapp_community_groups').delete().in('workspace_id', others).eq('group_key', g.key);
      }
      // Grupo encaminhado (ex.: grupo novo numa comunidade com regra): move conversas já recebidas, com registo.
      if (ws !== conn.workspace_id || commTarget) {
        await admin.rpc('whatsapp_move_group_conversations', {
          p_instance_id: conn.instance_id, p_group_key: g.key, p_target_workspace_id: ws, p_reason: 'community_sync',
        });
      }
    }
  }

  if (opts.checkGroupKey && !seen.has(opts.checkGroupKey)) {
    const ws = routeByKey.get(opts.checkGroupKey) ?? conn.workspace_id;
    await admin.from('whatsapp_community_groups').upsert({
      workspace_id: ws, instance_id: conn.instance_id, group_key: opts.checkGroupKey, community_id: null, checked_at: now,
    }, { onConflict: 'workspace_id,group_key' });
  }
  return { communities: list.length, groups: groupsSaved };
}
