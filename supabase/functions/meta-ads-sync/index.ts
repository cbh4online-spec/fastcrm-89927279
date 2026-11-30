// Contas de anúncios da Meta por organização: ligar (a partir do «Ligar com o Facebook»), ver o estado
// e sincronizar todos os dias o investimento e as leads de cada campanha para ad_spend_daily.
// O token fica só no servidor (nunca é devolvido). Chamadas: gestores (a sua organização), membros
// (estado) e o agendador interno (x-cron-secret, todas as contas).
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { corsHeaders } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/security.ts";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { readWebhookConfig } from "../_shared/metaLeadAds/handler.ts";
import { type AdminClient, type MetaLeadAdsConfig, graphRequest, isPermanentGraphError } from "../_shared/metaLeadAds/pipeline.ts";
import { openMetaTicket, sealMetaTicket } from "../_shared/metaLeadAds/ticket.ts";
import { adAccountDigits, lisbonRange, parseInsightRows } from "../_shared/metaLeadAds/adsInsights.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const accountId = z.string().regex(/^(act_)?\d{1,64}$/);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), workspaceId: z.string().uuid() }),
  z.object({ action: z.literal("oauth_ads"), workspaceId: z.string().uuid(), code: z.string().min(10).max(2000), redirectUri: z.string().url().max(300) }),
  z.object({ action: z.literal("list_accounts"), workspaceId: z.string().uuid(), ticket: z.string().min(20).max(4000) }),
  z.object({ action: z.literal("connect_accounts"), workspaceId: z.string().uuid(), ticket: z.string().min(20).max(4000),
    accountIds: z.array(accountId).min(1).max(20) }),
  z.object({ action: z.literal("disconnect"), workspaceId: z.string().uuid(), accountId }),
  z.object({ action: z.literal("sync"), workspaceId: z.string().uuid().optional(), days: z.number().int().min(1).max(90).optional() }),
]);

// Login só para os anúncios (configuração «FastCRM Ads Insights», só ads_read): separado do login das
// Páginas, para uma permissão por aprovar nunca bloquear a entrada de leads.
const DEFAULT_ADS_LOGIN_CONFIG_ID = "1469806861344762";
const OAUTH_RETURN_PATH = "/dashboard/meta/lead-forms";
function adsLoginConfigId(): string {
  const fromEnv = Deno.env.get("META_ADS_LOGIN_CONFIG_ID") ?? "";
  return /^\d{5,32}$/.test(fromEnv) ? fromEnv : DEFAULT_ADS_LOGIN_CONFIG_ID;
}

async function exchangeCode(config: MetaLeadAdsConfig, code: string, redirectUri: string): Promise<string | null> {
  if (!config.appId) return null;
  try {
    const url = new URL("https://graph.facebook.com/v26.0/oauth/access_token");
    url.searchParams.set("client_id", config.appId);
    url.searchParams.set("client_secret", config.appSecret);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("code", code);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const body = await response.json().catch(() => null) as { access_token?: unknown } | null;
    if (response.ok && typeof body?.access_token === "string" && body.access_token.length >= 20) return body.access_token;
    log("oauth_code_exchange_failed", { http_status: response.status });
  } catch {
    log("oauth_code_exchange_exception");
  }
  return null;
}

const ACCOUNT_PUBLIC = "ad_account_id, name, currency, is_active, last_synced_at, last_error, token_expires_at, created_at";

function log(category: string, details: Record<string, string | number> = {}) {
  try {
    console.warn(JSON.stringify({ event: "meta_ads_sync", category, ...details }));
  } catch {
    // o registo nunca altera a resposta
  }
}

/** Token de longa duração (cerca de 60 dias) a partir do token da autorização. */
async function longLivedToken(config: MetaLeadAdsConfig, token: string): Promise<{ token: string; expiresAt: string | null }> {
  if (!config.appId) return { token, expiresAt: null };
  try {
    const url = new URL("https://graph.facebook.com/v26.0/oauth/access_token");
    url.searchParams.set("grant_type", "fb_exchange_token");
    url.searchParams.set("client_id", config.appId);
    url.searchParams.set("client_secret", config.appSecret);
    url.searchParams.set("fb_exchange_token", token);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const body = await response.json().catch(() => null) as { access_token?: unknown; expires_in?: unknown } | null;
    if (response.ok && typeof body?.access_token === "string" && body.access_token.length >= 20) {
      const seconds = typeof body.expires_in === "number" ? body.expires_in : null;
      return { token: body.access_token, expiresAt: seconds ? new Date(Date.now() + seconds * 1000).toISOString() : null };
    }
    log("token_exchange_failed", { http_status: response.status });
  } catch {
    log("token_exchange_exception");
  }
  return { token, expiresAt: null };
}

type AccountRow = { ad_account_id: string; workspace_id: string; access_token: string | null; is_active: boolean };

/** Lê os últimos `days` dias de insights por campanha e dia e grava (idempotente). */
async function syncAccount(admin: AdminClient, config: MetaLeadAdsConfig, account: AccountRow, days: number) {
  if (!account.access_token) return { ok: false as const, reason: "no_token" };
  const { since, until } = lisbonRange(days);
  let after: string | null = null;
  let saved = 0;
  for (let page = 0; page < 20; page += 1) {
    const params: Record<string, string> = {
      level: "campaign",
      fields: "campaign_id,campaign_name,spend,impressions,inline_link_clicks,actions",
      time_increment: "1",
      time_range: JSON.stringify({ since, until }),
      limit: "500",
    };
    if (after) params.after = after;
    const result = await graphRequest(config, account.access_token, `act_${account.ad_account_id}/insights`, { params });
    if (result.ok === false) {
      const permanent = isPermanentGraphError(result);
      const message = permanent
        ? "A Meta recusou o acesso a esta conta de anúncios. Volte a «Ligar com o Facebook» e autorize a leitura de anúncios."
        : "A Meta não respondeu. Tenta-se de novo na próxima sincronização.";
      await admin.from("meta_ad_accounts").update({ last_error: message, updated_at: new Date().toISOString() })
        .eq("ad_account_id", account.ad_account_id);
      log("insights_failed", { http_status: result.status, ...(result.code !== null ? { meta_error_code: result.code } : {}) });
      return { ok: false as const, reason: permanent ? "token_rejected" : "graph_failed" };
    }
    const body = result.data as { data?: unknown; paging?: { cursors?: { after?: unknown }; next?: unknown } };
    const rows = parseInsightRows(body.data).map((row) => ({
      workspace_id: account.workspace_id,
      ad_account_id: account.ad_account_id,
      day: row.day,
      campaign_id: row.campaignId,
      campaign_name: row.campaignName,
      spend: row.spend,
      leads: row.leads,
      impressions: row.impressions,
      clicks: row.clicks,
      updated_at: new Date().toISOString(),
    }));
    if (rows.length) {
      const { error } = await admin.from("ad_spend_daily").upsert(rows, { onConflict: "ad_account_id,campaign_id,day" });
      if (error) {
        log("store_failed");
        return { ok: false as const, reason: "store_failed" };
      }
      saved += rows.length;
    }
    const nextCursor = body.paging?.cursors?.after;
    if (!body.paging?.next || typeof nextCursor !== "string") break;
    after = nextCursor;
  }
  await admin.from("meta_ad_accounts").update({ last_synced_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString() })
    .eq("ad_account_id", account.ad_account_id);
  return { ok: true as const, saved };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const webhook = readWebhookConfig((name) => Deno.env.get(name));
  if (!supabaseUrl || !serviceKey || !webhook.appSecret) return json({ error: "configuration_unavailable" }, 503);
  const config: MetaLeadAdsConfig = { appId: webhook.appId ?? null, appSecret: webhook.appSecret };
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "invalid_input", message: "Pedido inválido." }, 400);
  const body = parsed.data;

  // Agendador interno: sincroniza todas as contas ativas.
  const cronSecret = req.headers.get("x-cron-secret");
  let internal = authenticateCronRequest(req) === null;
  if (!internal && cronSecret) {
    const { data: cfg } = await admin.from("_cron_config").select("value").eq("key", "meta_ads_sync_cron_secret").maybeSingle();
    internal = Boolean(cfg?.value) && cfg?.value === cronSecret;
  }
  if (internal) {
    if (body.action !== "sync") return json({ error: "forbidden" }, 403);
    let query = admin.from("meta_ad_accounts").select("ad_account_id, workspace_id, access_token, is_active").eq("is_active", true);
    if (body.workspaceId) query = query.eq("workspace_id", body.workspaceId);
    const { data: accounts } = await query;
    const results = [];
    for (const account of (accounts ?? []) as AccountRow[]) results.push(await syncAccount(admin, config, account, body.days ?? 7));
    return json({ ok: true, accounts: results.length, failed: results.filter((r) => !r.ok).length });
  }

  try {
    const auth = await requireAuth(req);
    const ws = body.workspaceId;
    if (!ws) return json({ error: "invalid_input", message: "Indique a organização." }, 400);
    const [{ data: isSuper }, { data: isMember }, { data: canManage }] = await Promise.all([
      admin.rpc("is_super_admin", { _user_id: auth.userId }),
      admin.rpc("is_workspace_member", { _user_id: auth.userId, _workspace_id: ws }),
      admin.rpc("can_manage_workspace", { _user_id: auth.userId, _workspace_id: ws }),
    ]);
    if (!isMember && !isSuper) return json({ error: "forbidden", message: "Sem acesso a esta organização." }, 403);
    const manager = !!canManage || !!isSuper;

    if (body.action === "status") {
      const { data } = await admin.from("meta_ad_accounts").select(ACCOUNT_PUBLIC).eq("workspace_id", ws).eq("is_active", true).order("created_at");
      return json({
        accounts: data ?? [], manager,
        oauth: config.appId ? { appId: config.appId, configId: adsLoginConfigId(), graphVersion: "v26.0" } : null,
      });
    }

    if (!manager) return json({ error: "forbidden", message: "Só gestores podem alterar as contas de anúncios." }, 403);

    // Regresso do login dos anúncios: troca o código por um token e devolve um bilhete para a escolha das contas.
    if (body.action === "oauth_ads") {
      let redirect: URL;
      try { redirect = new URL(body.redirectUri); } catch { return json({ error: "invalid_input", message: "Pedido inválido." }, 400); }
      if (redirect.protocol !== "https:" || redirect.pathname !== OAUTH_RETURN_PATH || redirect.search || redirect.hash) {
        return json({ error: "invalid_redirect", message: "Endereço de retorno inválido." }, 400);
      }
      const userToken = await exchangeCode(config, body.code, body.redirectUri);
      if (!userToken) return json({ error: "oauth_failed", message: "A Meta não confirmou a autorização. Tente ligar de novo." }, 400);
      return json({ ticket: await sealMetaTicket(config, userToken, auth.userId, ws) });
    }

    if (body.action === "list_accounts" || body.action === "connect_accounts") {
      const userToken = await openMetaTicket(config, body.ticket, auth.userId, ws);
      if (!userToken) return json({ error: "ticket_expired", message: "A autorização expirou. Volte a «Ligar com o Facebook»." }, 400);

      const listed = await graphRequest(config, userToken, "me/adaccounts", { params: { fields: "account_id,name,currency,account_status", limit: "200" } });
      if (listed.ok === false) {
        const noPermission = listed.code === 10 || listed.code === 200 || listed.code === 100;
        return json({
          error: noPermission ? "no_ads_permission" : "graph_failed",
          message: noPermission
            ? "A autorização não incluiu a leitura de anúncios (ads_read). Volte a «Ligar com o Facebook» e aceite essa permissão."
            : "A Meta não respondeu. Tente de novo dentro de momentos.",
        }, 400);
      }
      const available = (((listed.data as { data?: unknown }).data ?? []) as { account_id?: unknown; name?: unknown; currency?: unknown; account_status?: unknown }[])
        .map((row) => ({
          id: adAccountDigits(row.account_id),
          name: typeof row.name === "string" ? row.name.slice(0, 200) : null,
          currency: typeof row.currency === "string" ? row.currency.slice(0, 8) : null,
          active: row.account_status === 1,
        }))
        .filter((row): row is { id: string; name: string | null; currency: string | null; active: boolean } => !!row.id);
      const { data: linkedRows } = await admin.from("meta_ad_accounts").select("ad_account_id, workspace_id, is_active")
        .in("ad_account_id", available.map((row) => row.id));
      const linked = new Map(((linkedRows ?? []) as { ad_account_id: string; workspace_id: string; is_active: boolean }[])
        .filter((row) => row.is_active).map((row) => [row.ad_account_id, row.workspace_id]));

      if (body.action === "list_accounts") {
        return json({
          accounts: available.map((row) => ({
            ...row,
            linkedHere: linked.get(row.id) === ws,
            linkedElsewhere: linked.has(row.id) && linked.get(row.id) !== ws,
          })),
        });
      }

      const chosen = body.accountIds.map(adAccountDigits).filter((id): id is string => !!id);
      const { token, expiresAt } = await longLivedToken(config, userToken);
      const results: { id: string; name: string | null; ok: boolean; message?: string; saved?: number }[] = [];
      for (const id of chosen) {
        const account = available.find((row) => row.id === id);
        if (!account) {
          results.push({ id, name: null, ok: false, message: "Esta conta de anúncios não está na autorização." });
          continue;
        }
        if (linked.has(id) && linked.get(id) !== ws) {
          results.push({ id, name: account.name, ok: false, message: "Esta conta de anúncios já está ligada a outra organização." });
          continue;
        }
        const now = new Date().toISOString();
        const { error } = await admin.from("meta_ad_accounts").upsert({
          ad_account_id: id, workspace_id: ws, name: account.name, currency: account.currency, access_token: token,
          token_expires_at: expiresAt, is_active: true, last_error: null, created_by: auth.userId, updated_at: now,
        }, { onConflict: "ad_account_id" });
        if (error) {
          results.push({ id, name: account.name, ok: false, message: "Não foi possível guardar a ligação." });
          continue;
        }
        const sync = await syncAccount(admin, config, { ad_account_id: id, workspace_id: ws, access_token: token, is_active: true }, 90);
        results.push(sync.ok
          ? { id, name: account.name, ok: true, saved: sync.saved }
          : { id, name: account.name, ok: true, message: "Ligada, mas a primeira leitura falhou. Tenta-se de novo automaticamente." });
      }
      return json({ ok: results.some((row) => row.ok), results });
    }

    if (body.action === "disconnect") {
      const id = adAccountDigits(body.accountId);
      const { error } = await admin.from("meta_ad_accounts")
        .update({ is_active: false, access_token: null, updated_at: new Date().toISOString() })
        .eq("ad_account_id", id).eq("workspace_id", ws);
      if (error) return json({ error: "store_failed", message: "Não foi possível desligar." }, 500);
      return json({ ok: true });
    }

    if (body.action === "sync") {
      const { data: accounts } = await admin.from("meta_ad_accounts").select("ad_account_id, workspace_id, access_token, is_active")
        .eq("workspace_id", ws).eq("is_active", true);
      const results = [];
      for (const account of (accounts ?? []) as AccountRow[]) results.push(await syncAccount(admin, config, account, body.days ?? 30));
      return json({ ok: results.every((r) => r.ok), accounts: results.length, failed: results.filter((r) => !r.ok).length });
    }

    return json({ error: "invalid_input" }, 400);
  } catch (error) {
    if (error instanceof Response) return error;
    log("unexpected_error");
    return json({ error: "internal_error", message: "Erro inesperado." }, 500);
  }
});
