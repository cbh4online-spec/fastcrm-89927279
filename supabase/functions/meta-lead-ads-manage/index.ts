// Gestão de Meta Lead Ads por workspace: ligar Páginas, escolher formulários e importar leads.
// Só gestores do workspace alteram; o token de Página fica no servidor e nunca é devolvido.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { corsHeaders } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/security.ts";
import { ENSI_PAGE_ID, EXCLUDED_FORM_IDS, isMetaId, mergeTags, parseGraphLead } from "../_shared/metaLeadAds/core.ts";
import { readWebhookConfig } from "../_shared/metaLeadAds/handler.ts";
import {
  type AdminClient,
  type MetaLeadAdsConfig,
  graphRequest,
  isPermanentGraphError,
  parseFormMeta,
  processLead,
} from "../_shared/metaLeadAds/pipeline.ts";
import { fetchRecentLeads, recordPageHealth } from "../_shared/metaLeadAds/reconcile.ts";
import { ENSI_CONFIG } from "../_shared/metaLeadAds/ensiCore.ts";
import { excludedPagesMessage, filterPageCandidates, genericOwnsPageHealth, noPagesMessage, withMetaCode } from "../_shared/metaLeadAds/pageCandidates.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const metaId = z.string().regex(/^\d{1,64}$/);
const tags = z.array(z.string().trim().min(1).max(60)).max(10);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), workspaceId: z.string().uuid() }),
  // `token`: colado pelo gestor. `ticket`: autorização «Ligar com o Facebook» à espera da escolha de Páginas.
  z.object({ action: z.literal("connect"), workspaceId: z.string().uuid(),
    token: z.string().trim().min(20).max(2000).optional(), ticket: z.string().min(40).max(6000).optional(),
    pageIds: z.array(metaId).max(25).optional() }),
  z.object({ action: z.literal("oauth_connect"), workspaceId: z.string().uuid(),
    code: z.string().trim().min(10).max(2000), redirectUri: z.string().url().max(500) }),
  z.object({ action: z.literal("sync_forms"), workspaceId: z.string().uuid(), pageId: metaId }),
  z.object({ action: z.literal("update_page"), workspaceId: z.string().uuid(), pageId: metaId,
    acceptAllForms: z.boolean().optional(), defaultTags: tags.optional(),
    createTask: z.boolean().optional(), taskDueHours: z.number().int().min(1).max(168).optional(),
    checkContacts: z.boolean().optional(), createOpportunity: z.boolean().optional() }),
  z.object({ action: z.literal("update_form"), workspaceId: z.string().uuid(), formId: metaId,
    enabled: z.boolean().optional(), tags: tags.optional() }),
  z.object({ action: z.literal("import_leads"), workspaceId: z.string().uuid(), formId: metaId }),
  z.object({ action: z.literal("disconnect"), workspaceId: z.string().uuid(), pageId: metaId }),
]);

const PAGE_PUBLIC = "page_id, page_name, accept_all_forms, default_tags, is_active, subscribed_at, token_expires_at, created_at, create_task, task_due_hours, check_contacts, create_opportunity, messaging_enabled, instagram_username";
const FORM_PUBLIC = "form_id, page_id, form_name, form_status, enabled, tags, leads_count, last_lead_at";

type Candidate = { id: string; name: string | null; token: string };

/** Troca um token curto por um de longa duração; devolve null (e o código de erro da Meta) se a Meta recusar. */
async function exchangeLongLived(config: MetaLeadAdsConfig, token: string): Promise<{ token: string | null; rejected: boolean; code: number | null }> {
  if (!config.appId) return { token: null, rejected: false, code: null };
  try {
    const url = new URL("https://graph.facebook.com/v26.0/oauth/access_token");
    url.searchParams.set("grant_type", "fb_exchange_token");
    url.searchParams.set("client_id", config.appId);
    url.searchParams.set("client_secret", config.appSecret);
    url.searchParams.set("fb_exchange_token", token);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const body = await response.json().catch(() => null);
    if (response.ok && typeof body?.access_token === "string" && body.access_token.length >= 20) return { token: body.access_token, rejected: false, code: null };
    const code = body?.error?.code;
    console.warn(JSON.stringify({ event: "meta_lead_ads_manage", category: "token_exchange_failed",
      http_status: response.status, ...(Number.isSafeInteger(code) ? { meta_error_code: code } : {}) }));
    // Só conta como recusa do token quando a Meta respondeu com um erro (não numa falha de rede).
    return { token: null, rejected: !!body?.error, code: Number.isSafeInteger(code) ? code : null };
  } catch {
    console.warn(JSON.stringify({ event: "meta_lead_ads_manage", category: "token_exchange_exception" }));
  }
  return { token: null, rejected: false, code: null };
}

type Resolution =
  /** Token válido: Páginas que se podem ligar aqui e as que estão reservadas a outro workspace. */
  | { kind: "pages"; pages: Candidate[]; excluded: Candidate[] }
  /** A Meta recusou o token (código 190, ou a troca por longa duração foi recusada e nada mais respondeu). */
  | { kind: "invalid_token"; code: number | null }
  /** A Meta não respondeu como esperado (outro erro): não se diz ao gestor que o token é inválido. */
  | { kind: "graph_error"; code: number | null };

/**
 * Aceita um token de utilizador (lista as Páginas que gere) ou um token de Página (só essa).
 * Usa primeiro o token de longa duração: os tokens de Página que dele derivam não expiram.
 * A escolha das Páginas que podem ser ligadas neste workspace é feita por `filterPageCandidates`
 * (a Página ENSI só no PHARLISS); as restantes são devolvidas em `excluded` para o gestor ser avisado.
 */
async function resolveCandidates(config: MetaLeadAdsConfig, token: string, workspaceId: string): Promise<Resolution> {
  const exchange = await exchangeLongLived(config, token);
  const attempts = exchange.token && exchange.token !== token ? [exchange.token, token] : [token];
  const codes: (number | null)[] = [];
  const finish = (all: Candidate[]): Resolution => {
    const { allowed, excluded } = filterPageCandidates(all, workspaceId);
    return { kind: "pages", pages: allowed, excluded };
  };

  let userTokenWithoutPages = false;
  for (const attempt of attempts) {
    const accounts = await graphRequest(config, attempt, "me/accounts", { params: { fields: "id,name,access_token", limit: "100" } });
    if (!accounts.ok) { codes.push(accounts.code); continue; }
    const list = (accounts.data as { data?: unknown[] }).data;
    const candidates: Candidate[] = [];
    for (const item of (Array.isArray(list) ? list : []) as { id?: unknown; name?: unknown; access_token?: unknown }[]) {
      if (isMetaId(item?.id) && typeof item.access_token === "string") {
        candidates.push({ id: item.id, name: typeof item.name === "string" ? item.name.slice(0, 200) : null, token: item.access_token });
      }
    }
    if (candidates.length) return finish(candidates);
    userTokenWithoutPages = true;
  }
  // Token de Página: /me é a própria Página. `category` só existe em Páginas, por isso um token de
  // utilizador sem Páginas nunca é confundido com uma Página (o pedido falha e cai em «sem Páginas»).
  for (const attempt of attempts) {
    const me = await graphRequest(config, attempt, "me", { params: { fields: "id,name,category" } });
    if (!me.ok) { codes.push(me.code); continue; }
    const page = me.data as { id?: unknown; name?: unknown; category?: unknown };
    if (isMetaId(page.id) && typeof page.category === "string") {
      return finish([{ id: page.id, name: typeof page.name === "string" ? page.name.slice(0, 200) : null, token: attempt }]);
    }
  }
  // O token é válido (a Meta listou as Páginas do utilizador), mas não deu nenhuma.
  if (userTokenWithoutPages) return { kind: "pages", pages: [], excluded: [] };
  if (codes.includes(190)) return { kind: "invalid_token", code: 190 };
  if (exchange.rejected) return { kind: "invalid_token", code: exchange.code };
  return { kind: "graph_error", code: codes.find((code) => code !== null) ?? null };
}

// A app usa «Facebook Login for Business»: o pedido de autorização leva o ID de uma configuração de login
// (permissões de leads e Páginas) em vez dos âmbitos. Não é segredo. Outra app define o seu por variável.
const DEFAULT_APP_ID = "2582678412103949";
const DEFAULT_LOGIN_CONFIG_ID = "1562796209240114"; // «FastCRM Lead Ads»
function loginConfigId(appId: string): string | null {
  const fromEnv = Deno.env.get("META_LEAD_ADS_LOGIN_CONFIG_ID") ?? "";
  if (/^\d{5,32}$/.test(fromEnv)) return fromEnv;
  return appId === DEFAULT_APP_ID ? DEFAULT_LOGIN_CONFIG_ID : null;
}

/** Caminho da página que inicia e recebe o «Ligar com o Facebook»; o resto do endereço é validado pela Meta. */
const OAUTH_RETURN_PATH = "/dashboard/meta/lead-forms";
export const OAUTH_SCOPES = [
  "leads_retrieval", "pages_manage_metadata", "pages_show_list", "pages_read_engagement", "business_management",
  "pages_messaging", "instagram_basic", "instagram_manage_messages",
  // GET /{page}/leadgen_forms devolve (#200) sem pages_manage_ads.
  "pages_manage_ads",
];

/** Troca o código devolvido pelo ecrã de autorização da Meta por um token de utilizador. */
async function exchangeOAuthCode(config: MetaLeadAdsConfig, code: string, redirectUri: string): Promise<string | null> {
  if (!config.appId) return null;
  try {
    const url = new URL("https://graph.facebook.com/v26.0/oauth/access_token");
    url.searchParams.set("client_id", config.appId);
    url.searchParams.set("client_secret", config.appSecret);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("code", code);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const body = await response.json().catch(() => null);
    if (response.ok && typeof body?.access_token === "string" && body.access_token.length >= 20) return body.access_token;
    const errorCode = body?.error?.code;
    console.warn(JSON.stringify({ event: "meta_lead_ads_manage", category: "oauth_code_exchange_failed",
      http_status: response.status, ...(Number.isSafeInteger(errorCode) ? { meta_error_code: errorCode } : {}) }));
  } catch {
    console.warn(JSON.stringify({ event: "meta_lead_ads_manage", category: "oauth_code_exchange_exception" }));
  }
  return null;
}

// Bilhete: o token de utilizador cifrado (AES-GCM) e preso a quem autorizou e à organização, válido 10 minutos.
// Permite escolher as Páginas num segundo passo sem o token passar em claro pelo browser nem ser guardado.
async function ticketKey(config: MetaLeadAdsConfig) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`meta-lead-ads-ticket:${config.appSecret}`));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}
const toBase64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));

async function sealTicket(config: MetaLeadAdsConfig, token: string, userId: string, workspaceId: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify({ t: token, u: userId, w: workspaceId, e: Date.now() + 10 * 60_000 }));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await ticketKey(config), plain));
  const out = new Uint8Array(iv.length + cipher.length);
  out.set(iv); out.set(cipher, iv.length);
  return toBase64Url(out);
}

async function openTicket(config: MetaLeadAdsConfig, ticket: string, userId: string, workspaceId: string): Promise<string | null> {
  try {
    const bytes = fromBase64Url(ticket);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, await ticketKey(config), bytes.slice(12));
    const data = JSON.parse(new TextDecoder().decode(plain)) as { t?: unknown; u?: unknown; w?: unknown; e?: unknown };
    if (typeof data.t !== "string" || data.u !== userId || data.w !== workspaceId || typeof data.e !== "number" || data.e < Date.now()) return null;
    return data.t;
  } catch {
    return null;
  }
}

async function tokenExpiry(config: MetaLeadAdsConfig, token: string): Promise<string | null> {
  if (!config.appId) return null;
  try {
    const url = new URL("https://graph.facebook.com/v26.0/debug_token");
    url.searchParams.set("input_token", token);
    url.searchParams.set("access_token", `${config.appId}|${config.appSecret}`);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const expires = response.ok ? (await response.json())?.data?.expires_at : null;
    return typeof expires === "number" && expires > 0 ? new Date(expires * 1000).toISOString() : null;
  } catch {
    return null;
  }
}

async function syncForms(admin: AdminClient, config: MetaLeadAdsConfig, page: { page_id: string; workspace_id: string; page_access_token: string; accept_all_forms: boolean }) {
  const result = await graphRequest(config, page.page_access_token, `${page.page_id}/leadgen_forms`, {
    params: { fields: "id,name,status,questions{key,label,type,options{key,value}}", limit: "100" },
  });
  if (!result.ok) return { ok: false as const, code: result.code };
  const list = (result.data as { data?: unknown[] }).data;
  let synced = 0;
  for (const item of Array.isArray(list) ? list : []) {
    const meta = parseFormMeta(item);
    if (!meta || EXCLUDED_FORM_IDS.has(meta.id)) continue;
    const { data: existing } = await admin.from("meta_lead_forms").select("form_id, workspace_id").eq("form_id", meta.id).maybeSingle();
    if (existing && existing.workspace_id !== page.workspace_id) continue;
    const fresh = { form_name: meta.name, form_status: meta.status, questions: meta.questions, updated_at: new Date().toISOString() };
    const { error } = existing
      ? await admin.from("meta_lead_forms").update(fresh).eq("form_id", meta.id)
      : await admin.from("meta_lead_forms").insert({ form_id: meta.id, page_id: page.page_id, workspace_id: page.workspace_id, enabled: page.accept_all_forms, ...fresh });
    if (!error) synced += 1;
  }
  return { ok: true as const, synced };
}

/**
 * ID (à escala da app) do utilizador do Facebook dono de um token de utilizador do fluxo «Ligar com o Facebook».
 * Fica em `meta_lead_pages.authorized_by_fb_user_id` para o callback `meta-data-deletion` encontrar os tokens
 * que esse utilizador autorizou. Nunca é devolvido ao browser. Melhor esforço: null se a Meta não responder.
 */
async function facebookUserId(config: MetaLeadAdsConfig, userToken: string): Promise<string | null> {
  try {
    const me = await graphRequest(config, userToken, "me", { params: { fields: "id" } });
    const id = me.ok ? (me.data as { id?: unknown }).id : null;
    return isMetaId(id) ? id : null;
  } catch {
    return null;
  }
}

/** Texto para o gestor a partir do erro da Meta, sempre com o código («(código Meta 200)») para o suporte. */
const graphMessage = (code: number | null) => withMetaCode(
  code === 190 ? "A Meta recusou o token (inválido ou expirado). Gere um novo e volte a ligar."
    : code === 10 || code === 200 ? "O token não tem as permissões necessárias (leads_retrieval, pages_manage_metadata, pages_show_list, pages_read_engagement)."
    : "A Meta não respondeu como esperado. Tente de novo dentro de momentos.",
  code,
);

/** Avisos (não erros) a mostrar ao gestor: Páginas autorizadas na Meta que não podem ser ligadas aqui. */
const noticesFor = (excluded: Candidate[]): string[] => {
  const message = excludedPagesMessage(excluded);
  return message ? [message] : [];
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    const auth = await requireAuth(req);
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: "invalid_input", message: "Pedido inválido." }, 400);
    const body = parsed.data;
    const ws = body.workspaceId;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [{ data: isSuper }, { data: isMember }, { data: canManage }] = await Promise.all([
      admin.rpc("is_super_admin", { _user_id: auth.userId }),
      admin.rpc("is_workspace_member", { _user_id: auth.userId, _workspace_id: ws }),
      admin.rpc("can_manage_workspace", { _user_id: auth.userId, _workspace_id: ws }),
    ]);
    if (!isMember && !isSuper) return json({ error: "forbidden", message: "Sem acesso a esta organização." }, 403);
    const manager = !!canManage || !!isSuper;

    const webhook = readWebhookConfig((name) => Deno.env.get(name));
    const configured = !!webhook.appSecret && !!webhook.verifyToken;

    if (body.action === "status") {
      const [{ data: pages }, { data: forms }, { data: health }] = await Promise.all([
        admin.from("meta_lead_pages").select(PAGE_PUBLIC).eq("workspace_id", ws).eq("is_active", true).order("created_at"),
        admin.from("meta_lead_forms").select(FORM_PUBLIC).eq("workspace_id", ws).order("last_lead_at", { ascending: false, nullsFirst: false }),
        admin.from("meta_lead_page_health")
          .select("page_id, source, page_name, status, error_code, checked_at, last_ok_at, failing_since, recovered_total, last_recovered_at")
          .eq("workspace_id", ws),
      ]);
      return json({ manager, configured, pages: pages ?? [], forms: forms ?? [], health: health ?? [],
        oauth: webhook.appId ? { appId: webhook.appId, scopes: OAUTH_SCOPES, graphVersion: "v26.0", configId: loginConfigId(webhook.appId) } : null });
    }

    if (!manager) return json({ error: "forbidden", message: "Só gestores podem alterar a ligação à Meta." }, 403);
    if (!webhook.appSecret) return json({ error: "not_configured", message: "A ligação à Meta ainda não está configurada no servidor." }, 503);
    const config: MetaLeadAdsConfig = { appId: webhook.appId ?? null, appSecret: webhook.appSecret };

    const loadPage = async (pageId: string) => {
      const { data } = await admin.from("meta_lead_pages")
        .select("page_id, workspace_id, page_name, page_access_token, accept_all_forms, default_tags, is_active")
        .eq("page_id", pageId).eq("workspace_id", ws).maybeSingle();
      return data as { page_id: string; workspace_id: string; page_name: string | null; page_access_token: string | null; accept_all_forms: boolean; default_tags: string[]; is_active: boolean } | null;
    };

    // `authorizedBy`: utilizador do Facebook que autorizou (fluxo OAuth); null para tokens colados à mão.
    const connectPages = async (chosen: Candidate[], authorizedBy: string | null) => {
      const results: { pageId: string; name: string | null; ok: boolean; message?: string; forms?: number }[] = [];
      for (const candidate of chosen) {
        const { data: existing } = await admin.from("meta_lead_pages").select("workspace_id").eq("page_id", candidate.id).maybeSingle();
        if (existing && existing.workspace_id !== ws) {
          results.push({ pageId: candidate.id, name: candidate.name, ok: false, message: "Esta Página já está ligada a outra organização." });
          continue;
        }
        // Subscreve a app à Página: é isto que faz a Meta avisar o CRM de cada lead e de cada mensagem.
        // Sem a permissão de mensagens, a Meta recusa o pedido completo; nesse caso ficam só os leads.
        let subscribed = await graphRequest(config, candidate.token, `${candidate.id}/subscribed_apps`, {
          method: "POST", params: { subscribed_fields: "leadgen,messages,messaging_postbacks" },
        });
        const messagingEnabled = subscribed.ok;
        if (!subscribed.ok) {
          subscribed = await graphRequest(config, candidate.token, `${candidate.id}/subscribed_apps`, {
            method: "POST", params: { subscribed_fields: "leadgen" },
          });
        }
        if (!subscribed.ok) {
          results.push({ pageId: candidate.id, name: candidate.name, ok: false, message: graphMessage(subscribed.code) });
          continue;
        }
        const now = new Date().toISOString();
        const expiresAt = await tokenExpiry(config, candidate.token);
        // Conta profissional de Instagram ligada à Página (melhor esforço): identifica as mensagens do Instagram.
        let instagram: { id: string; username: string | null } | null = null;
        if (messagingEnabled) {
          const linked = await graphRequest(config, candidate.token, candidate.id, { params: { fields: "instagram_business_account{id,username}" } });
          const account = linked.ok ? (linked.data as { instagram_business_account?: { id?: unknown; username?: unknown } }).instagram_business_account : null;
          if (account && isMetaId(account.id)) {
            const { data: taken } = await admin.from("meta_lead_pages").select("page_id").eq("instagram_account_id", account.id).neq("page_id", candidate.id).maybeSingle();
            if (!taken) instagram = { id: account.id, username: typeof account.username === "string" ? account.username.slice(0, 100) : null };
          }
        }
        const row = {
          page_name: candidate.name, page_access_token: candidate.token, token_expires_at: expiresAt,
          is_active: true, subscribed_at: now, updated_at: now,
          messaging_enabled: messagingEnabled, instagram_account_id: instagram?.id ?? null, instagram_username: instagram?.username ?? null,
          authorized_by_fb_user_id: authorizedBy,
        };
        const { error } = existing
          ? await admin.from("meta_lead_pages").update(row).eq("page_id", candidate.id)
          : await admin.from("meta_lead_pages").insert({ page_id: candidate.id, workspace_id: ws, created_by: auth.userId, ...row });
        if (error) {
          results.push({ pageId: candidate.id, name: candidate.name, ok: false, message: "Não foi possível guardar a ligação." });
          continue;
        }
        const page = await loadPage(candidate.id);
        const forms = page?.page_access_token
          ? await syncForms(admin, config, { ...page, page_access_token: page.page_access_token })
          : { ok: false as const, code: null };
        const warning = !forms.ok ? "Página ligada, mas não foi possível ler os formulários. Use «Atualizar formulários»."
          : expiresAt ? "Página ligada, mas a Meta só deu um acesso temporário. Volte a ligar antes de expirar." : undefined;
        results.push({ pageId: candidate.id, name: candidate.name, ok: true, forms: forms.ok ? forms.synced : 0,
          ...(warning ? { message: warning } : {}) });
      }
      return results;
    };

    /**
     * No ecrã do Facebook, as Páginas desmarcadas perdem o acesso da app — e com ele os leads.
     * Depois de cada ligação confirma-se o acesso a todas as Páginas das organizações deste utilizador
     * (incluindo a ENSI, se for membro da Pharliss) e devolve-se o que ficou sem acesso.
     */
    const accessWarnings = async (): Promise<{ pageId: string; name: string | null; workspace: string | null }[]> => {
      const warnings: { pageId: string; name: string | null; workspaceId: string }[] = [];
      try {
        const { data: memberships } = await admin.from("workspace_members").select("workspace_id").eq("user_id", auth.userId);
        const workspaceIds = ((memberships ?? []) as { workspace_id: string }[]).map((row) => row.workspace_id);
        if (!workspaceIds.length) return [];
        const { data: pages } = await admin.from("meta_lead_pages")
          .select("page_id, workspace_id, page_name, page_access_token")
          .in("workspace_id", workspaceIds).eq("is_active", true);
        for (const page of (pages ?? []) as { page_id: string; workspace_id: string; page_name: string | null; page_access_token: string | null }[]) {
          if (!page.page_access_token) continue;
          const check = await graphRequest(config, page.page_access_token, page.page_id, { params: { fields: "id" } });
          if (!check.ok && isPermanentGraphError(check as { ok: false; status: number; code: number | null; subcode: number | null })) {
            warnings.push({ pageId: page.page_id, name: page.page_name, workspaceId: page.workspace_id });
            // A linha de saúde da Página ENSI pertence ao fluxo ENSI (verificado logo abaixo).
            if (genericOwnsPageHealth(page.page_id)) await recordPageHealth(admin, { pageId: page.page_id, workspaceId: page.workspace_id, source: "generic", pageName: page.page_name, ok: false, errorCode: (check as { code: number | null }).code, recovered: 0 });
          }
        }
        const ensiToken = Deno.env.get("ENSI_META_PAGE_ACCESS_TOKEN");
        const ensiSecret = Deno.env.get("ENSI_META_APP_SECRET");
        if (workspaceIds.includes(ENSI_CONFIG.workspaceId) && ensiToken && ensiSecret) {
          const ensi = await fetchRecentLeads({ appId: ENSI_CONFIG.appId, appSecret: ensiSecret }, ensiToken, ENSI_CONFIG.formId, Math.floor(Date.now() / 1000) - 3600);
          if (!ensi.ok && ensi.permanent) {
            if (!warnings.some((item) => item.pageId === ENSI_CONFIG.pageId)) warnings.push({ pageId: ENSI_CONFIG.pageId, name: "ENSI", workspaceId: ENSI_CONFIG.workspaceId });
            await recordPageHealth(admin, { pageId: ENSI_CONFIG.pageId, workspaceId: ENSI_CONFIG.workspaceId, source: "ensi", pageName: "ENSI", ok: false, errorCode: ensi.code, recovered: 0 });
          }
        }
        if (!warnings.length) return [];
        const { data: workspaces } = await admin.from("workspaces").select("id, name").in("id", [...new Set(warnings.map((item) => item.workspaceId))]);
        const names = new Map(((workspaces ?? []) as { id: string; name: string | null }[]).map((row) => [row.id, row.name]));
        return warnings.map((item) => ({ pageId: item.pageId, name: item.name, workspace: names.get(item.workspaceId) ?? null }));
      } catch {
        // a verificação nunca faz falhar a ligação
        return [];
      }
    };

    if (body.action === "oauth_connect") {
      let redirect: URL;
      try { redirect = new URL(body.redirectUri); } catch { return json({ error: "invalid_input", message: "Pedido inválido." }, 400); }
      if (redirect.protocol !== "https:" || redirect.pathname !== OAUTH_RETURN_PATH || redirect.search || redirect.hash) {
        return json({ error: "invalid_redirect", message: "Endereço de retorno inválido." }, 400);
      }
      const userToken = await exchangeOAuthCode(config, body.code, body.redirectUri);
      if (!userToken) return json({ error: "oauth_failed", message: "A Meta não confirmou a autorização. Tente ligar de novo." }, 400);
      // A Meta só devolve as Páginas que o utilizador escolheu no ecrã de autorização.
      const resolved = await resolveCandidates(config, userToken, ws);
      if (resolved.kind === "invalid_token") {
        return json({ error: "oauth_failed", message: withMetaCode("A Meta não confirmou a autorização. Tente ligar de novo.", resolved.code) }, 400);
      }
      if (resolved.kind === "graph_error") return json({ error: "graph_failed", message: graphMessage(resolved.code) }, 502);
      const notices = noticesFor(resolved.excluded);
      if (!resolved.pages.length) {
        return json({ error: "no_pages", message: noPagesMessage(resolved.excluded), accessWarnings: await accessWarnings() }, 400);
      }
      // Várias Páginas autorizadas: o gestor escolhe quais ficam nesta organização.
      if (resolved.pages.length > 1) {
        return json({ needsSelection: true, pages: resolved.pages.map(({ id, name }) => ({ id, name })), notices,
          ticket: await sealTicket(config, userToken, auth.userId, ws), accessWarnings: await accessWarnings() });
      }
      const results = await connectPages(resolved.pages, await facebookUserId(config, userToken));
      return json({ ok: results.some((result) => result.ok), results, notices, accessWarnings: await accessWarnings() });
    }

    if (body.action === "connect") {
      const token = body.ticket ? await openTicket(config, body.ticket, auth.userId, ws) : body.token ?? null;
      if (!token) {
        return json({ error: "invalid_token", message: body.ticket ? "A autorização expirou. Volte a ligar com o Facebook." : "Cole um token de acesso." }, 400);
      }
      const resolved = await resolveCandidates(config, token, ws);
      // Só se diz que o token é inválido quando a Meta o recusou (código 190 ou troca recusada).
      if (resolved.kind === "invalid_token") {
        return json({ error: "invalid_token", message: body.ticket
          ? withMetaCode("A autorização do Facebook deixou de ser válida. Volte a ligar com o Facebook.", resolved.code)
          : graphMessage(resolved.code ?? 190) }, 400);
      }
      if (resolved.kind === "graph_error") return json({ error: "graph_failed", message: graphMessage(resolved.code) }, 502);
      const candidates = resolved.pages;
      // Com `pageIds` o gestor já viu o aviso no passo da escolha: não se repete.
      const notices = body.pageIds ? [] : noticesFor(resolved.excluded);
      // Token válido, mas sem Páginas que se possam ligar aqui.
      if (!candidates.length) return json({ error: "no_pages", message: noPagesMessage(resolved.excluded) }, 400);
      // Sem escolha e com várias Páginas: devolve a lista para o gestor escolher (sem guardar nada).
      if (!body.pageIds && candidates.length > 1) {
        return json({ needsSelection: true, pages: candidates.map(({ id, name }) => ({ id, name })), notices });
      }
      const chosen = body.pageIds ? candidates.filter((candidate) => body.pageIds!.includes(candidate.id)) : candidates;
      if (!chosen.length) {
        // Uma Página escolhida que está reservada a outro workspace recebe a explicação certa.
        const reserved = body.pageIds ? resolved.excluded.filter((page) => body.pageIds!.includes(page.id)) : [];
        return json({ error: "no_pages", message: excludedPagesMessage(reserved) ?? "O token não dá acesso às Páginas escolhidas." }, 400);
      }

      // O bilhete só existe no fluxo «Ligar com o Facebook» (token de utilizador); um token colado fica sem autor.
      const results = await connectPages(chosen, body.ticket ? await facebookUserId(config, token) : null);
      return json({ ok: results.some((result) => result.ok), results, notices, accessWarnings: await accessWarnings() });
    }

    if (body.action === "update_form") {
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (body.enabled !== undefined) patch.enabled = body.enabled;
      if (body.tags !== undefined) patch.tags = mergeTags(body.tags);
      const { data, error } = await admin.from("meta_lead_forms").update(patch).eq("form_id", body.formId).eq("workspace_id", ws).select("form_id");
      if (error || !data?.length) return json({ error: "not_found", message: "Formulário não encontrado." }, 404);
      return json({ ok: true });
    }

    if (body.action === "import_leads") {
      // O formulário ENSI entra só pelo fluxo próprio (webhook ENSI + reconciliação ENSI).
      if (EXCLUDED_FORM_IDS.has(body.formId)) return json({ error: "excluded_form", message: "Este formulário tem fluxo próprio e os leads já entram automaticamente." }, 400);
      const { data: form } = await admin.from("meta_lead_forms").select("form_id, page_id, enabled").eq("form_id", body.formId).eq("workspace_id", ws).maybeSingle();
      if (!form) return json({ error: "not_found", message: "Formulário não encontrado." }, 404);
      if (!form.enabled) return json({ error: "form_disabled", message: "Ative o formulário antes de importar." }, 400);
      const page = await loadPage(form.page_id);
      if (!page?.is_active || !page.page_access_token) return json({ error: "not_connected", message: "A Página deste formulário não está ligada." }, 400);
      const result = await graphRequest(config, page.page_access_token, `${form.form_id}/leads`, {
        params: { fields: "id,form_id,created_time,field_data,campaign_id,adset_id,ad_id", limit: "200" },
      });
      if (!result.ok) return json({ error: "graph_failed", message: graphMessage(result.code) }, 502);
      const list = (result.data as { data?: unknown[] }).data;
      const counts = { imported: 0, duplicates: 0, ignored: 0, failed: 0 };
      for (const item of Array.isArray(list) ? list : []) {
        // O endpoint de leads do formulário nem sempre repete o form_id em cada linha.
        const lead = parseGraphLead({ form_id: form.form_id, ...(item as Record<string, unknown>) });
        if (!lead) { counts.ignored += 1; continue; }
        const outcome = await processLead(admin, config, { leadId: lead.id, formId: form.form_id, pageId: page.page_id }, { prefetched: lead, notify: false });
        if (outcome.kind === "accepted") counts.imported += 1;
        else if (outcome.kind === "duplicate") counts.duplicates += 1;
        else if (outcome.kind === "ignored") counts.ignored += 1;
        else counts.failed += 1;
      }
      // Leads que entraram antes de o seguimento existir (ou em que falhou) recebem agora a tarefa em falta.
      let followups = 0;
      try {
        const { data: requested } = await admin.rpc("meta_lead_ads_request_followup", { p_workspace_id: ws, p_form_id: form.form_id });
        followups = typeof requested === "number" ? requested : 0;
      } catch {
        // o seguimento em falta nunca faz falhar a importação
      }
      return json({ ok: true, ...counts, followups });
    }

    // Ações sobre uma Página já ligada a este workspace.
    const page = await loadPage(body.pageId);
    if (!page) return json({ error: "not_found", message: "Página não encontrada nesta organização." }, 404);

    if (body.action === "update_page") {
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (body.acceptAllForms !== undefined) patch.accept_all_forms = body.acceptAllForms;
      if (body.defaultTags !== undefined) patch.default_tags = mergeTags(body.defaultTags);
      if (body.createTask !== undefined) patch.create_task = body.createTask;
      if (body.taskDueHours !== undefined) patch.task_due_hours = body.taskDueHours;
      if (body.checkContacts !== undefined) patch.check_contacts = body.checkContacts;
      if (body.createOpportunity !== undefined) patch.create_opportunity = body.createOpportunity;
      const { error } = await admin.from("meta_lead_pages").update(patch).eq("page_id", page.page_id);
      if (error) return json({ error: "store_failed", message: "Não foi possível guardar." }, 500);
      return json({ ok: true });
    }

    if (body.action === "sync_forms") {
      if (!page.page_access_token) return json({ error: "not_connected", message: "Volte a ligar esta Página." }, 400);
      const forms = await syncForms(admin, config, { ...page, page_access_token: page.page_access_token });
      if (!forms.ok) return json({ error: "graph_failed", message: graphMessage(forms.code) }, 502);
      return json({ ok: true, forms: forms.synced });
    }

    if (body.action === "disconnect") {
      // A Página ENSI partilha a mesma app: nunca se cancela a subscrição dela por aqui.
      if (page.page_access_token && page.page_id !== ENSI_PAGE_ID) {
        // Melhor esforço: deixar de receber eventos desta Página.
        await graphRequest(config, page.page_access_token, `${page.page_id}/subscribed_apps`, { method: "DELETE" });
      }
      const { error } = await admin.from("meta_lead_pages")
        .update({ is_active: false, page_access_token: null, subscribed_at: null, messaging_enabled: false, instagram_account_id: null, authorized_by_fb_user_id: null, updated_at: new Date().toISOString() })
        .eq("page_id", page.page_id);
      if (error) return json({ error: "store_failed", message: "Não foi possível desligar." }, 500);
      return json({ ok: true });
    }

    return json({ error: "invalid_input" }, 400);
  } catch (error) {
    if (error instanceof Response) return error;
    console.warn(JSON.stringify({ event: "meta_lead_ads_manage", category: "unexpected" }));
    return json({ error: "unexpected", message: "Ocorreu um erro inesperado." }, 500);
  }
});
