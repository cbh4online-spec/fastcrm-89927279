// Meta → Publicações: ligar Páginas para publicar, guardar, agendar e publicar no Facebook e no Instagram.
// O token da Página fica só no servidor (meta_publishing_pages, nunca é devolvido). O browser lê
// social_posts por RLS e escreve apenas por aqui. Chamadas: membros (estado), gestores (o resto) e o
// agendador interno (x-cron-secret, ação `run`, de minuto a minuto). Contrato: docs/meta-publicacoes.md.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { corsHeaders } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/security.ts";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { isMetaId } from "../_shared/metaLeadAds/core.ts";
import { readWebhookConfig } from "../_shared/metaLeadAds/handler.ts";
import { excludedPagesMessage, filterPageCandidates } from "../_shared/metaLeadAds/pageCandidates.ts";
import { type AdminClient, type MetaLeadAdsConfig, graphRequest } from "../_shared/metaLeadAds/pipeline.ts";
import { openMetaTicket, sealMetaTicket } from "../_shared/metaLeadAds/ticket.ts";
import {
  type NetworkOutcome,
  type PublishMedia,
  RECONNECT_MESSAGE,
  TEMPORARY_MESSAGE,
  classifyGraphError,
  publishToFacebook,
  publishToInstagram,
} from "../_shared/metaSocial/publish.ts";
import {
  type NetworkAttempt,
  type SocialMedia,
  PROCESSING_TIMEOUT_MESSAGE,
  isWorkspaceMediaPath,
  limitAttempts,
  mediaTypeFromMime,
  resolvePostStatus,
  splitMediaPath,
  validatePost,
} from "../_shared/metaSocial/rules.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const BUCKET = "social-posts";
const OAUTH_RETURN_PATH = "/dashboard/meta/publicacoes";
const RUN_BUDGET_MS = 50_000;
const NOW_BUDGET_MS = 75_000;

const metaId = z.string().regex(/^\d{1,64}$/);
const ticket = z.string().min(20).max(4000);
const PostInput = z.object({
  id: z.string().uuid().optional(),
  pageId: metaId,
  targets: z.array(z.string().max(20)).max(4),
  caption: z.string().max(20_000).default(""),
  linkUrl: z.string().max(4000).nullish(),
  media: z.array(z.object({ path: z.string().min(1).max(400), type: z.enum(["image", "video"]), mime: z.string().max(100) })).max(50).default([]),
  mode: z.enum(["draft", "schedule", "now"]),
  scheduledAt: z.string().max(40).nullish(),
});
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), workspaceId: z.string().uuid() }),
  z.object({ action: z.literal("oauth"), workspaceId: z.string().uuid(), code: z.string().min(10).max(2000), redirectUri: z.string().url().max(300) }),
  z.object({ action: z.literal("list_pages"), workspaceId: z.string().uuid(), ticket }),
  z.object({ action: z.literal("connect_pages"), workspaceId: z.string().uuid(), ticket, pageIds: z.array(metaId).min(1).max(20) }),
  z.object({ action: z.literal("disconnect"), workspaceId: z.string().uuid(), pageId: metaId }),
  z.object({ action: z.literal("save"), workspaceId: z.string().uuid(), post: PostInput }),
  z.object({ action: z.literal("cancel"), workspaceId: z.string().uuid(), postId: z.string().uuid() }),
  z.object({ action: z.literal("retry"), workspaceId: z.string().uuid(), postId: z.string().uuid() }),
  z.object({ action: z.literal("delete"), workspaceId: z.string().uuid(), postId: z.string().uuid() }),
  z.object({ action: z.literal("run") }),
]);

function log(category: string, details: Record<string, string | number> = {}) {
  try {
    console.warn(JSON.stringify({ event: "meta_social_publish", category, ...details }));
  } catch {
    // o registo nunca altera a resposta
  }
}

/** Login próprio («FastCRM Publicações»): o config_id vem só do segredo; sem ele a ligação não está disponível. */
function publishLoginConfigId(): string | null {
  const fromEnv = Deno.env.get("META_PUBLISH_LOGIN_CONFIG_ID") ?? "";
  return /^\d{5,32}$/.test(fromEnv) ? fromEnv : null;
}

function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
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

/**
 * Token de longa duração a partir do token da autorização (o mesmo método de meta-lead-ads-manage):
 * os tokens de Página que dele derivam não expiram, o que é indispensável para publicar agendado.
 */
async function longLivedToken(config: MetaLeadAdsConfig, token: string): Promise<string | null> {
  if (!config.appId) return null;
  try {
    const url = new URL("https://graph.facebook.com/v26.0/oauth/access_token");
    url.searchParams.set("grant_type", "fb_exchange_token");
    url.searchParams.set("client_id", config.appId);
    url.searchParams.set("client_secret", config.appSecret);
    url.searchParams.set("fb_exchange_token", token);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const body = await response.json().catch(() => null) as { access_token?: unknown } | null;
    if (response.ok && typeof body?.access_token === "string" && body.access_token.length >= 20) return body.access_token;
    log("token_exchange_failed", { http_status: response.status });
  } catch {
    log("token_exchange_exception");
  }
  return null;
}

/** ID (à escala da app) do utilizador do Facebook que autorizou, para o pedido de eliminação de dados. Nunca vai para o browser. */
async function facebookUserId(config: MetaLeadAdsConfig, userToken: string): Promise<string | null> {
  try {
    const me = await graphRequest(config, userToken, "me", { params: { fields: "id" } });
    const id = me.ok ? (me.data as { id?: unknown }).id : null;
    return isMetaId(id) ? id : null;
  } catch {
    return null;
  }
}

type PageCandidate = { id: string; name: string | null; token: string; igUserId: string | null; igUsername: string | null };

/** Páginas da autorização onde o utilizador pode criar conteúdo (tarefa CREATE_CONTENT ou MANAGE). */
async function publishablePages(config: MetaLeadAdsConfig, userToken: string) {
  const pages: PageCandidate[] = [];
  let after: string | null = null;
  for (let page = 0; page < 5; page += 1) {
    const params: Record<string, string> = { fields: "id,name,access_token,tasks,instagram_business_account{id,username}", limit: "100" };
    if (after) params.after = after;
    const listed = await graphRequest(config, userToken, "me/accounts", { params });
    if (listed.ok === false) return { ok: false as const, result: listed };
    const body = listed.data as { data?: unknown; paging?: { cursors?: { after?: unknown }; next?: unknown } };
    for (const item of (Array.isArray(body.data) ? body.data : []) as {
      id?: unknown; name?: unknown; access_token?: unknown; tasks?: unknown; instagram_business_account?: { id?: unknown; username?: unknown } | null;
    }[]) {
      if (!isMetaId(item?.id) || typeof item.access_token !== "string" || item.access_token.length < 20) continue;
      const tasks = Array.isArray(item.tasks) ? item.tasks : [];
      if (!tasks.includes("CREATE_CONTENT") && !tasks.includes("MANAGE")) continue;
      const instagram = item.instagram_business_account;
      const instagramId = instagram?.id;
      const igUserId = isMetaId(instagramId) ? instagramId : null;
      pages.push({
        id: item.id,
        name: typeof item.name === "string" ? item.name.slice(0, 200) : null,
        token: item.access_token,
        igUserId,
        igUsername: igUserId && typeof instagram?.username === "string" ? instagram.username.slice(0, 100) : null,
      });
    }
    const nextCursor = body.paging?.cursors?.after;
    if (!body.paging?.next || typeof nextCursor !== "string") break;
    after = nextCursor;
  }
  return { ok: true as const, pages };
}

type PageRow = { page_id: string; workspace_id: string; page_access_token: string | null; ig_user_id: string | null; is_active: boolean };

type PostRow = {
  id: string;
  workspace_id: string;
  page_id: string;
  targets: string[];
  caption: string;
  link_url: string | null;
  media: SocialMedia[] | null;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  fb_status: string | null;
  fb_post_id: string | null;
  fb_attempt_at?: string | null;
  ig_status: string | null;
  ig_container_id: string | null;
  attempts: number;
};

type NetworkResult = { attempt: NetworkAttempt; error: string | null; outcome: NetworkOutcome | null };

/** Resultado de uma rede com os limites de tentativas aplicados e a mensagem a mostrar. */
function settle(outcome: NetworkOutcome, attempts: number): NetworkResult {
  if (outcome.status === "published") return { attempt: "published", error: null, outcome };
  if (outcome.status === "processing") {
    const attempt = limitAttempts("processing", attempts);
    return { attempt, error: attempt === "failed" ? PROCESSING_TIMEOUT_MESSAGE : null, outcome };
  }
  const attempt = limitAttempts(outcome.failure.retryable ? "retry" : "failed", attempts);
  const gaveUp = outcome.failure.retryable && attempt === "failed";
  return {
    attempt,
    error: gaveUp ? "A Meta não respondeu depois de várias tentativas. Tente de novo mais tarde." : outcome.failure.message,
    outcome,
  };
}

const unavailable = (message: string, retryable: boolean): NetworkOutcome => ({
  status: "failed",
  containerId: null,
  failure: { kind: retryable ? "temporary" : "generic", message, retryable, status: 0, code: null, subcode: null },
});

/**
 * Publica uma publicação já reservada (`status = 'publishing'`) nas redes que ainda faltam e grava o
 * resultado. Uma rede com `fb_status`/`ig_status` = `published` nunca é repetida.
 */
async function publishPost(admin: AdminClient, config: MetaLeadAdsConfig, post: PostRow, deadline: number): Promise<Record<string, unknown> | null> {
  const targets = Array.isArray(post.targets) ? post.targets : [];
  // Só as redes pendentes: uma rede que já falhou de forma definitiva nesta publicação (por exemplo sem
  // resposta da Meta, enquanto o vídeo do Instagram ainda é processado) nunca é repetida pela retoma
  // automática; só «Tentar de novo» a volta a pôr como pendente.
  const wantFacebook = targets.includes("facebook") && post.fb_status !== "published" && post.fb_status !== "failed";
  const wantInstagram = targets.includes("instagram") && post.ig_status !== "published" && post.ig_status !== "failed";
  const media = Array.isArray(post.media) ? post.media : [];
  const remaining = () => deadline - Date.now();

  const { data: pageData } = await admin.from("meta_publishing_pages")
    .select("page_id, workspace_id, page_access_token, ig_user_id, is_active").eq("page_id", post.page_id).maybeSingle();
  const page = pageData as PageRow | null;
  const usable = !!page && page.is_active && page.workspace_id === post.workspace_id && !!page.page_access_token;

  let facebook: NetworkResult | null = null;
  let instagram: NetworkResult | null = null;
  let reconnect = false;

  if (!usable) {
    const outcome = unavailable("Esta Página já não está ligada. Volte a ligar a Página em Meta → Publicações.", false);
    if (wantFacebook) facebook = settle(outcome, post.attempts);
    if (wantInstagram) instagram = settle(outcome, post.attempts);
  } else {
    // Links assinados de 1 hora para a Meta ir buscar os ficheiros (nunca registados).
    let resolved: PublishMedia[] | null = [];
    const resuming = !!post.ig_container_id;
    if (media.length && (wantFacebook || (wantInstagram && !resuming))) {
      for (const item of media) {
        const { data, error } = await admin.storage.from(BUCKET).createSignedUrl(item.path, 3600);
        if (error || !data?.signedUrl) { resolved = null; break; }
        resolved.push({ type: item.type, url: data.signedUrl });
      }
    }
    const deps = { config, token: page!.page_access_token as string };
    if (resolved === null) {
      log("media_link_failed", { post_id: post.id });
      const outcome = unavailable("Não foi possível ler os ficheiros da publicação. Tenta-se de novo automaticamente.", true);
      if (wantFacebook) facebook = settle(outcome, post.attempts);
      if (wantInstagram && !resuming) instagram = settle(outcome, post.attempts);
    }
    // Uma tentativa anterior começou a publicar no Facebook e nunca gravou o resultado (a função caiu
    // a meio): não se repete às cegas, para a publicação nunca sair em duplicado.
    if (wantFacebook && !facebook && post.fb_attempt_at) {
      facebook = settle(unavailable(
        "Não foi possível confirmar se a publicação saiu no Facebook. Veja na Página se já saiu antes de tentar de novo.", false), post.attempts);
    }
    if (wantFacebook && !facebook) {
      await admin.from("social_posts").update({ fb_attempt_at: new Date().toISOString() }).eq("id", post.id);
      const outcome = await publishToFacebook(
        { ...deps, videoTimeoutMs: Math.max(10_000, Math.min(45_000, remaining() - 3_000)) },
        { pageId: post.page_id, caption: post.caption ?? "", linkUrl: post.link_url, media: resolved ?? [] },
      );
      facebook = settle(outcome, post.attempts);
      // Grava já o que saiu no Facebook: o Instagram pode demorar e uma queda a meio não pode repeti-lo.
      if (outcome.status === "published") {
        await admin.from("social_posts")
          .update({ fb_status: "published", fb_post_id: outcome.id, fb_error: null, fb_attempt_at: null }).eq("id", post.id);
      }
    }
    if (wantInstagram && !instagram) {
      const outcome = await publishToInstagram(
        { ...deps, pollBudgetMs: Math.max(0, Math.min(40_000, remaining() - 8_000)) },
        {
          igUserId: page!.ig_user_id ?? "",
          caption: post.caption ?? "",
          media: resolved ?? [],
          containerId: post.ig_container_id,
          onContainer: async (containerId) => {
            await admin.from("social_posts").update({ ig_container_id: containerId }).eq("id", post.id);
          },
        },
      );
      instagram = settle(outcome, post.attempts);
    }
  }

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { updated_at: now, fb_attempt_at: null };
  const states: NetworkAttempt[] = [];
  for (const target of targets) {
    const already = target === "facebook" ? post.fb_status === "published" : post.ig_status === "published";
    const result = target === "facebook" ? facebook : instagram;
    states.push(already ? "published" : result?.attempt ?? "failed"); // sem resultado = já tinha falhado
  }
  for (const [network, result] of [["facebook", facebook], ["instagram", instagram]] as const) {
    if (!result) continue;
    const outcome = result.outcome;
    if (outcome?.status === "failed") {
      if (outcome.failure.kind === "reconnect") reconnect = true;
      log("network_failed", {
        post_id: post.id, network, kind: outcome.failure.kind, http_status: outcome.failure.status,
        ...(outcome.failure.code !== null ? { meta_error_code: outcome.failure.code } : {}),
        ...(outcome.failure.subcode !== null ? { meta_error_subcode: outcome.failure.subcode } : {}),
      });
    }
    const status = result.attempt === "published" ? "published" : result.attempt === "failed" ? "failed" : "pending";
    if (network === "facebook") {
      patch.fb_status = status;
      patch.fb_error = result.error;
      if (outcome?.status === "published") patch.fb_post_id = outcome.id;
    } else {
      patch.ig_status = status;
      patch.ig_error = result.error;
      if (outcome?.status === "published") {
        patch.ig_media_id = outcome.id;
        patch.ig_permalink = outcome.permalink;
        patch.ig_container_id = null;
      } else if (result.attempt === "failed" && outcome?.status === "processing") {
        patch.ig_container_id = null; // desistiu de esperar pelo vídeo
      } else if (outcome) {
        patch.ig_container_id = outcome.containerId ?? null;
      }
    }
  }

  const status = resolvePostStatus(states);
  patch.status = status;
  // `publishing` (vídeo em processamento): a reserva fica com a hora atual e a RPC retoma passados 5 minutos.
  patch.locked_at = status === "publishing" ? now : null;
  if (status === "scheduled" && !post.scheduled_at) patch.scheduled_at = now;
  if ((status === "published" || status === "partial") && !post.published_at) patch.published_at = now;

  if (usable && (reconnect || states.includes("published"))) {
    await admin.from("meta_publishing_pages")
      .update({ last_error: reconnect ? RECONNECT_MESSAGE : null, updated_at: now }).eq("page_id", post.page_id);
  }
  const { data: saved, error } = await admin.from("social_posts").update(patch).eq("id", post.id).select("*").maybeSingle();
  if (error) log("store_failed", { post_id: post.id });
  log("post_processed", { post_id: post.id, status, attempts: post.attempts });
  return (saved as Record<string, unknown> | null) ?? null;
}

/** Confirma que cada ficheiro é desta organização e existe no bucket; o tipo vem do ficheiro guardado. */
async function verifyMedia(admin: AdminClient, workspaceId: string, media: readonly SocialMedia[]): Promise<{ media: SocialMedia[] } | { message: string }> {
  const verified: SocialMedia[] = [];
  for (const item of media) {
    if (!isWorkspaceMediaPath(item.path, workspaceId)) return { message: "Há ficheiros que não pertencem a esta organização. Volte a carregá-los." };
    const { folder, name } = splitMediaPath(item.path);
    const { data, error } = await admin.storage.from(BUCKET).list(folder, { limit: 100, search: name });
    if (error) return { message: "Não foi possível confirmar os ficheiros. Tente de novo dentro de momentos." };
    const file = ((data ?? []) as { name: string; metadata?: { mimetype?: unknown } | null }[]).find((entry) => entry.name === name);
    if (!file) return { message: "Um dos ficheiros já não existe. Volte a carregá-lo." };
    const stored = typeof file.metadata?.mimetype === "string" ? file.metadata.mimetype.toLowerCase() : item.mime.toLowerCase();
    const type = mediaTypeFromMime(stored);
    if (!type) return { message: "Só são aceites imagens JPEG ou PNG e vídeos MP4 ou MOV." };
    verified.push({ path: item.path, type, mime: stored });
  }
  return { media: verified };
}

/** Apaga do bucket os ficheiros que mais nenhuma publicação da organização usa (melhor esforço). */
async function removeUnusedFiles(admin: AdminClient, workspaceId: string, media: readonly SocialMedia[]) {
  const unused: string[] = [];
  for (const item of media) {
    if (!isWorkspaceMediaPath(item.path, workspaceId)) continue;
    const { data, error } = await admin.from("social_posts").select("id").eq("workspace_id", workspaceId)
      .contains("media", JSON.stringify([{ path: item.path }])).limit(1);
    if (!error && !(data ?? []).length) unused.push(item.path);
  }
  if (!unused.length) return;
  const { error } = await admin.storage.from(BUCKET).remove(unused);
  if (error) log("media_remove_failed");
}

const EDITABLE = ["draft", "scheduled", "failed"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const startedAt = Date.now();

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const webhook = readWebhookConfig((name) => Deno.env.get(name));
  if (!supabaseUrl || !serviceKey || !webhook.appSecret) return json({ error: "configuration_unavailable" }, 503);
  const config: MetaLeadAdsConfig = { appId: webhook.appId ?? null, appSecret: webhook.appSecret };
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "invalid_input", message: "Pedido inválido." }, 400);
  const body = parsed.data;

  // Agendador interno: publica o que está na hora e retoma o que ficou a meio.
  const cronSecret = req.headers.get("x-cron-secret");
  let internal = authenticateCronRequest(req) === null;
  if (!internal && cronSecret) {
    const { data: cfg } = await admin.from("_cron_config").select("value").eq("key", "meta_social_publish_cron_secret").maybeSingle();
    internal = typeof cfg?.value === "string" && cfg.value.length > 0 && sameSecret(cfg.value, cronSecret);
  }
  if (internal) {
    if (body.action !== "run") return json({ error: "forbidden" }, 403);
    const deadline = startedAt + RUN_BUDGET_MS;
    const { data: claimed, error } = await admin.rpc("social_posts_claim_due", { p_limit: 10 });
    if (error) {
      log("claim_failed");
      return json({ error: "store_failed" }, 500);
    }
    const posts = (claimed ?? []) as PostRow[];
    let processed = 0;
    let failed = 0;
    for (const post of posts) {
      // Sem tempo: devolve as restantes à fila (sem gastar a tentativa) para o próximo minuto.
      if (deadline - Date.now() < 12_000) {
        await admin.from("social_posts").update({
          status: "scheduled", locked_at: null, attempts: Math.max(0, (post.attempts ?? 1) - 1),
          scheduled_at: post.scheduled_at ?? new Date().toISOString(), updated_at: new Date().toISOString(),
        }).eq("id", post.id).eq("status", "publishing");
        continue;
      }
      // Salvaguarda: uma publicação que rebenta sempre a meio não fica a ser retomada para sempre.
      if ((post.attempts ?? 0) > 8) {
        const message = "Não foi possível concluir a publicação. Veja na Página se já saiu antes de tentar de novo.";
        await admin.from("social_posts").update({
          status: post.fb_status === "published" || post.ig_status === "published" ? "partial" : "failed",
          locked_at: null, updated_at: new Date().toISOString(),
          ...(post.targets?.includes("facebook") && post.fb_status !== "published" ? { fb_status: "failed", fb_error: message } : {}),
          ...(post.targets?.includes("instagram") && post.ig_status !== "published" ? { ig_status: "failed", ig_error: message } : {}),
        }).eq("id", post.id).eq("status", "publishing");
        processed += 1;
        failed += 1;
        log("post_abandoned", { post_id: post.id });
        continue;
      }
      try {
        const saved = await publishPost(admin, config, post, deadline);
        processed += 1;
        if (!saved || saved.status === "failed" || saved.status === "partial") failed += 1;
      } catch {
        // Fica em `publishing`; a RPC volta a reservá-la passados 5 minutos.
        processed += 1;
        failed += 1;
        log("post_exception", { post_id: post.id });
      }
    }
    return json({ ok: true, processed, failed });
  }

  try {
    if (body.action === "run") return json({ error: "forbidden" }, 403);
    const auth = await requireAuth(req);
    const ws = body.workspaceId;
    const [{ data: isSuper }, { data: isMember }, { data: canManage }] = await Promise.all([
      admin.rpc("is_super_admin", { _user_id: auth.userId }),
      admin.rpc("is_workspace_member", { _user_id: auth.userId, _workspace_id: ws }),
      admin.rpc("can_manage_workspace", { _user_id: auth.userId, _workspace_id: ws }),
    ]);
    if (!isMember && !isSuper) return json({ error: "forbidden", message: "Sem acesso a esta organização." }, 403);
    const manager = !!canManage || !!isSuper;

    if (body.action === "status") {
      const { data } = await admin.from("meta_publishing_pages")
        .select("page_id, page_name, ig_user_id, ig_username, last_error, created_at")
        .eq("workspace_id", ws).eq("is_active", true).order("created_at");
      const configId = publishLoginConfigId();
      return json({
        manager,
        oauth: config.appId && configId ? { appId: config.appId, configId, graphVersion: "v26.0" } : null,
        pages: data ?? [],
      });
    }

    if (!manager) return json({ error: "forbidden", message: "Só gestores podem gerir as publicações." }, 403);

    // Regresso do login das publicações: troca o código por um token e devolve um bilhete para a escolha das Páginas.
    if (body.action === "oauth") {
      if (!publishLoginConfigId()) return json({ error: "oauth_unavailable", message: "A ligação para publicar ainda não está disponível." }, 400);
      let redirect: URL;
      try { redirect = new URL(body.redirectUri); } catch { return json({ error: "invalid_input", message: "Pedido inválido." }, 400); }
      if (redirect.protocol !== "https:" || redirect.pathname !== OAUTH_RETURN_PATH || redirect.search || redirect.hash) {
        return json({ error: "invalid_redirect", message: "Endereço de retorno inválido." }, 400);
      }
      const userToken = await exchangeCode(config, body.code, body.redirectUri);
      if (!userToken) return json({ error: "oauth_failed", message: "A Meta não confirmou a autorização. Tente ligar de novo." }, 400);
      return json({ ticket: await sealMetaTicket(config, userToken, auth.userId, ws) });
    }

    if (body.action === "list_pages" || body.action === "connect_pages") {
      const userToken = await openMetaTicket(config, body.ticket, auth.userId, ws);
      if (!userToken) return json({ error: "ticket_expired", message: "A autorização expirou. Volte a ligar com o Facebook." }, 400);

      // Ao ligar, os tokens das Páginas são lidos com o token de longa duração (não expiram).
      let sourceToken = userToken;
      if (body.action === "connect_pages") {
        const longLived = await longLivedToken(config, userToken);
        if (!longLived) {
          return json({ error: "oauth_failed", message: "A Meta não confirmou a autorização de longa duração. Volte a ligar com o Facebook." }, 400);
        }
        sourceToken = longLived;
      }
      const listed = await publishablePages(config, sourceToken);
      if (listed.ok === false) {
        const noPermission = classifyGraphError(listed.result).kind === "reconnect";
        log("list_pages_failed", { http_status: listed.result.status, ...(listed.result.code !== null ? { meta_error_code: listed.result.code } : {}) });
        return json({
          error: noPermission ? "no_publish_permission" : "graph_failed",
          message: noPermission
            ? "A autorização não incluiu as permissões para publicar. Volte a ligar com o Facebook e aceite todas as permissões pedidas."
            : "A Meta não respondeu. Tente de novo dentro de momentos.",
        }, 400);
      }
      // Regra da Página ENSI: só pode ser ligada no workspace PHARLISS, e nunca é omitida em silêncio.
      const { allowed, excluded } = filterPageCandidates(listed.pages, ws);
      const reservedNotice = excludedPagesMessage(excluded);

      const candidateIds = listed.pages.map((page) => page.id);
      const { data: linkedRows } = candidateIds.length
        ? await admin.from("meta_publishing_pages").select("page_id, workspace_id, is_active").in("page_id", candidateIds)
        : { data: [] };
      const linked = new Map(((linkedRows ?? []) as { page_id: string; workspace_id: string; is_active: boolean }[])
        .filter((row) => row.is_active).map((row) => [row.page_id, row.workspace_id]));

      if (body.action === "list_pages") {
        const notice = reservedNotice ?? (allowed.length ? null
          : "A Meta não devolveu nenhuma Página onde possa publicar. Volte a ligar com o Facebook, carregue em «Editar definições» e marque a Página (e a conta de Instagram) que quer usar.");
        return json({
          pages: allowed.map((page) => ({
            id: page.id,
            name: page.name,
            igUsername: page.igUsername,
            linkedHere: linked.get(page.id) === ws,
            linkedElsewhere: linked.has(page.id) && linked.get(page.id) !== ws,
          })),
          ...(notice ? { notice } : {}),
        });
      }

      const authorizedBy = await facebookUserId(config, sourceToken);
      const results: { id: string; name: string | null; ok: boolean; message?: string }[] = [];
      for (const id of [...new Set(body.pageIds)]) {
        const reserved = excluded.find((page) => page.id === id);
        if (reserved) {
          results.push({ id, name: reserved.name, ok: false, message: excludedPagesMessage([reserved]) ?? "Esta Página não pode ser ligada aqui." });
          continue;
        }
        const page = allowed.find((row) => row.id === id);
        if (!page) {
          results.push({ id, name: null, ok: false, message: "Esta Página não está na autorização ou não tem permissão para criar conteúdo." });
          continue;
        }
        if (linked.has(id) && linked.get(id) !== ws) {
          results.push({ id, name: page.name, ok: false, message: "Esta Página já está ligada a outra organização." });
          continue;
        }
        const { error } = await admin.from("meta_publishing_pages").upsert({
          page_id: id, workspace_id: ws, page_name: page.name, page_access_token: page.token,
          ig_user_id: page.igUserId, ig_username: page.igUsername, authorized_by_fb_user_id: authorizedBy,
          is_active: true, last_error: null, created_by: auth.userId, updated_at: new Date().toISOString(),
        }, { onConflict: "page_id" });
        results.push(error
          ? { id, name: page.name, ok: false, message: "Não foi possível guardar a ligação." }
          : page.igUserId
            ? { id, name: page.name, ok: true }
            : { id, name: page.name, ok: true, message: "Ligada só para o Facebook: a Página não tem uma conta profissional de Instagram associada." });
      }
      return json({ ok: results.some((row) => row.ok), results });
    }

    if (body.action === "disconnect") {
      const { error } = await admin.from("meta_publishing_pages")
        .update({ is_active: false, page_access_token: null, authorized_by_fb_user_id: null, updated_at: new Date().toISOString() })
        .eq("page_id", body.pageId).eq("workspace_id", ws);
      if (error) return json({ error: "store_failed", message: "Não foi possível desligar." }, 500);
      return json({ ok: true });
    }

    if (body.action === "save") {
      const input = body.post;
      const { data: pageData } = await admin.from("meta_publishing_pages")
        .select("page_id, ig_user_id").eq("page_id", input.pageId).eq("workspace_id", ws).eq("is_active", true).maybeSingle();
      const page = pageData as { page_id: string; ig_user_id: string | null } | null;
      if (!page) return json({ error: "page_not_linked", message: "Escolha uma Página ligada em Meta → Publicações." }, 400);

      const checked = await verifyMedia(admin, ws, input.media);
      if ("message" in checked) return json({ error: "invalid_post", message: checked.message }, 400);
      const caption = input.caption.replace(/\r\n/g, "\n").trimEnd();
      const linkUrl = input.linkUrl?.trim() || null;
      const scheduledAt = input.scheduledAt?.trim() || null;
      const errors = validatePost(
        { targets: input.targets, caption, linkUrl, media: checked.media, mode: input.mode, scheduledAt },
        { workspaceId: ws, pageHasInstagram: !!page.ig_user_id, now: new Date() },
      );
      if (errors.length) return json({ error: "invalid_post", message: errors[0], messages: errors }, 400);

      const nowIso = new Date().toISOString();
      const facebook = input.targets.includes("facebook");
      const instagram = input.targets.includes("instagram");
      const publishNow = input.mode === "now";
      const row = {
        workspace_id: ws,
        page_id: page.page_id,
        targets: [...(facebook ? ["facebook"] : []), ...(instagram ? ["instagram"] : [])],
        caption,
        link_url: linkUrl,
        media: checked.media,
        status: publishNow ? "publishing" : input.mode === "schedule" ? "scheduled" : "draft",
        scheduled_at: publishNow ? nowIso : scheduledAt ? new Date(scheduledAt).toISOString() : null,
        published_at: null,
        fb_status: facebook ? "pending" : null, fb_post_id: null, fb_error: null,
        ig_status: instagram ? "pending" : null, ig_container_id: null, ig_media_id: null, ig_permalink: null, ig_error: null,
        attempts: publishNow ? 1 : 0,
        locked_at: publishNow ? nowIso : null,
        updated_at: nowIso,
      };

      let saved: PostRow | null = null;
      if (input.id) {
        // Só se altera o que ainda não saiu; a condição no estado impede corridas com o agendador.
        const { data, error } = await admin.from("social_posts").update(row)
          .eq("id", input.id).eq("workspace_id", ws).in("status", EDITABLE)
          // Uma publicação que já saiu numa das redes não é alterada (voltaria a sair nessa rede).
          .or("fb_status.is.null,fb_status.neq.published").or("ig_status.is.null,ig_status.neq.published")
          .select("*").maybeSingle();
        if (error) return json({ error: "store_failed", message: "Não foi possível guardar a publicação." }, 500);
        if (!data) return json({ error: "not_editable", message: "Esta publicação já não pode ser alterada." }, 409);
        saved = data as PostRow;
      } else {
        const { data, error } = await admin.from("social_posts").insert({ ...row, created_by: auth.userId }).select("*").single();
        if (error || !data) return json({ error: "store_failed", message: "Não foi possível guardar a publicação." }, 500);
        saved = data as PostRow;
      }
      if (!publishNow) return json({ post: saved });
      const published = await publishPost(admin, config, saved, startedAt + NOW_BUDGET_MS);
      return json({ post: published ?? saved });
    }

    if (body.action === "cancel") {
      const { data, error } = await admin.from("social_posts")
        .update({ status: "cancelled", locked_at: null, updated_at: new Date().toISOString() })
        .eq("id", body.postId).eq("workspace_id", ws).in("status", EDITABLE)
        .or("fb_status.is.null,fb_status.neq.published").or("ig_status.is.null,ig_status.neq.published")
        .select("id").maybeSingle();
      if (error) return json({ error: "store_failed", message: "Não foi possível cancelar." }, 500);
      if (!data) return json({ error: "not_cancellable", message: "Esta publicação já não pode ser cancelada." }, 409);
      return json({ ok: true });
    }

    if (body.action === "retry") {
      const { data: current } = await admin.from("social_posts").select("*").eq("id", body.postId).eq("workspace_id", ws).maybeSingle();
      const post = current as PostRow | null;
      if (!post) return json({ error: "not_found", message: "Publicação não encontrada." }, 404);
      const nowIso = new Date().toISOString();
      const patch: Record<string, unknown> = { status: "publishing", locked_at: nowIso, attempts: 1, updated_at: nowIso };
      // Repete apenas a rede que falhou.
      if (post.targets?.includes("facebook") && post.fb_status !== "published") { patch.fb_status = "pending"; patch.fb_error = null; }
      if (post.targets?.includes("instagram") && post.ig_status !== "published") { patch.ig_status = "pending"; patch.ig_error = null; }
      const { data: reserved, error } = await admin.from("social_posts").update(patch)
        .eq("id", post.id).eq("workspace_id", ws).in("status", ["failed", "partial"]).select("*").maybeSingle();
      if (error) return json({ error: "store_failed", message: "Não foi possível repetir a publicação." }, 500);
      if (!reserved) return json({ error: "not_retryable", message: "Só é possível repetir publicações com erro." }, 409);
      const published = await publishPost(admin, config, reserved as PostRow, startedAt + NOW_BUDGET_MS);
      return json({ post: published ?? reserved });
    }

    if (body.action === "delete") {
      const { data, error } = await admin.from("social_posts").delete()
        .eq("id", body.postId).eq("workspace_id", ws).in("status", ["draft", "cancelled", "failed"]).select("id, media").maybeSingle();
      if (error) return json({ error: "store_failed", message: "Não foi possível apagar." }, 500);
      if (!data) return json({ error: "not_deletable", message: "Só é possível apagar rascunhos e publicações canceladas ou com erro." }, 409);
      const media = (data as { media?: SocialMedia[] | null }).media;
      if (Array.isArray(media) && media.length) await removeUnusedFiles(admin, ws, media);
      return json({ ok: true });
    }

    return json({ error: "invalid_input" }, 400);
  } catch (error) {
    if (error instanceof Response) return error;
    log("unexpected_error");
    return json({ error: "internal_error", message: "Erro inesperado." }, 500);
  }
});
