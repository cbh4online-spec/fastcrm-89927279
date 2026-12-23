// Atualização periódica (cron) ou manual das Comunidades WhatsApp. Só leitura na Z-API.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { corsHeaders } from '../_shared/cors.ts';
import { authenticateCronRequest } from '../_shared/cron-auth.ts';
import { syncConnectionCommunities } from '../_shared/zapiCommunities.ts';

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const body = await req.json().catch(() => ({}));

  try {
    if (body?.mode === 'cron') {
      const fail = authenticateCronRequest(req);
      if (fail) return fail;
      const { data: conns } = await admin.from('whatsapp_zapi_connections').select('id').eq('status', 'connected');
      const results: unknown[] = [];
      for (const c of conns ?? []) results.push(await syncConnectionCommunities(admin, c.id, { force: true }));
      return json({ ok: true, connections: results.length, results });
    }

    // Manual: utilizador membro do workspace.
    const auth = req.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
    const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
    const { data: claims } = await userClient.auth.getClaims(auth.slice(7));
    const userId = claims?.claims?.sub;
    if (!userId) return json({ error: 'Unauthorized' }, 401);
    const workspaceId = typeof body?.workspaceId === 'string' ? body.workspaceId : null;
    if (!workspaceId || !/^[0-9a-f-]{36}$/i.test(workspaceId)) return json({ error: 'workspaceId required' }, 400);
    const { data: m } = await admin.from('workspace_members').select('id').eq('workspace_id', workspaceId).eq('user_id', userId).maybeSingle();
    if (!m) {
      const { data: sa } = await admin.rpc('is_super_admin', { _user_id: userId });
      if (sa !== true) return json({ error: 'Forbidden' }, 403);
    }
    const { data: conn } = await admin.from('whatsapp_zapi_connections').select('id').eq('workspace_id', workspaceId).maybeSingle();
    if (!conn) return json({ ok: false, fallback: true, error: 'Sem ligação Z-API' });
    return json({ ok: true, ...(await syncConnectionCommunities(admin, conn.id, { force: true })) });
  } catch (e) {
    console.error('[sync-communities]', (e as Error).message);
    return json({ ok: false, internal_error: true });
  }
});
