// Callback de eliminação de dados (Data Deletion Request) e de desautorização (Deauthorize) da app Meta.
// A Meta envia um POST form-encoded com `signed_request` (HMAC-SHA256 com o segredo da app).
// URLs a configurar na app Meta:
//   eliminação:     https://<ref>.supabase.co/functions/v1/meta-data-deletion
//   desautorização: https://<ref>.supabase.co/functions/v1/meta-data-deletion?type=deauthorize
// Efeito: os tokens de Página autorizados por esse utilizador do Facebook são apagados e a ligação
// desativada. Os leads e mensagens do CRM pertencem ao negócio cliente (o FastCRM é subcontratante)
// e não são apagados aqui; o pedido fica registado em `meta_data_deletion_requests`.
import { createClient } from "npm:@supabase/supabase-js@2";
import { ENSI_PAGE_ID } from "../_shared/metaLeadAds/core.ts";
import { readWebhookConfig } from "../_shared/metaLeadAds/handler.ts";
import { type MetaLeadAdsConfig, graphRequest } from "../_shared/metaLeadAds/pipeline.ts";
import { callbackKind, deletionStatusUrl, newConfirmationCode, parseSignedRequest } from "../_shared/metaLeadAds/signedRequest.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const log = (category: string, extra: Record<string, unknown> = {}) =>
  console.log(JSON.stringify({ event: "meta_data_deletion", category, ...extra }));

const PUBLIC_ORIGIN = "https://fastcrm.metodopare.ai";

/** Lê `signed_request` do corpo form-encoded (ou JSON, por tolerância). */
async function readSignedRequest(req: Request): Promise<string | null> {
  const text = await req.text().catch(() => "");
  if (!text || text.length > 16_384) return null;
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    try {
      const body = JSON.parse(text) as { signed_request?: unknown };
      return typeof body?.signed_request === "string" ? body.signed_request : null;
    } catch {
      return null;
    }
  }
  return new URLSearchParams(text).get("signed_request");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const kind = callbackKind(new URL(req.url));

  const webhook = readWebhookConfig((name) => Deno.env.get(name));
  if (!webhook.appSecret) {
    log("not_configured", { kind });
    return json({ error: "configuration_unavailable" }, 503);
  }

  const parsed = await parseSignedRequest(await readSignedRequest(req), webhook.appSecret);
  if (!parsed.ok) {
    log("rejected", { kind, reason: parsed.reason });
    return json({ error: "invalid_signed_request" }, 400);
  }
  const facebookUserId = parsed.userId;
  const config: MetaLeadAdsConfig = { appId: webhook.appId ?? null, appSecret: webhook.appSecret };
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1) Registar o pedido antes de qualquer alteração, para haver sempre rasto e código de confirmação.
  const code = newConfirmationCode();
  const { data: request, error: insertError } = await admin.from("meta_data_deletion_requests")
    .insert({ confirmation_code: code, facebook_user_id: facebookUserId, kind, status: "received" })
    .select("id").single();
  if (insertError || !request) {
    log("store_failed", { kind });
    // 500: a Meta volta a tentar.
    return json({ error: "store_failed" }, 500);
  }

  // 2) Páginas ligadas com a autorização deste utilizador do Facebook.
  let pagesAffected = 0;
  let failed = false;
  try {
    const { data: pages, error } = await admin.from("meta_lead_pages")
      .select("page_id, page_access_token")
      .eq("authorized_by_fb_user_id", facebookUserId);
    if (error) throw error;
    for (const page of (pages ?? []) as { page_id: string; page_access_token: string | null }[]) {
      // Melhor esforço: deixar de receber eventos. A Página ENSI partilha a app e nunca é desubscrita por aqui.
      if (page.page_access_token && page.page_id !== ENSI_PAGE_ID) {
        try {
          const result = await graphRequest(config, page.page_access_token, `${page.page_id}/subscribed_apps`, { method: "DELETE" });
          if (!result.ok) log("unsubscribe_failed", { kind, http_status: result.status, ...(result.code !== null ? { meta_error_code: result.code } : {}) });
        } catch {
          log("unsubscribe_exception", { kind });
        }
      }
      const { error: updateError } = await admin.from("meta_lead_pages").update({
        page_access_token: null, is_active: false, subscribed_at: null, messaging_enabled: false,
        token_expires_at: null, authorized_by_fb_user_id: null, updated_at: new Date().toISOString(),
      }).eq("page_id", page.page_id);
      if (updateError) failed = true;
      else pagesAffected += 1;
    }
  } catch {
    failed = true;
  }

  // 2b) Páginas ligadas para publicar (Meta → Publicações) com a autorização deste utilizador: apagar o token.
  // Se a tabela ainda não existir o pedido segue normalmente; outro erro deixa o pedido como «failed»,
  // porque um token por apagar nunca pode ficar registado como eliminado.
  try {
    const { error: publishingError } = await admin.from("meta_publishing_pages")
      .update({ page_access_token: null, is_active: false, authorized_by_fb_user_id: null, updated_at: new Date().toISOString() })
      .eq("authorized_by_fb_user_id", facebookUserId);
    if (publishingError) {
      // Tabela ainda não criada (migração por aplicar): não há tokens de publicação para apagar.
      const missingTable = publishingError.code === "42P01" || publishingError.code === "PGRST205";
      if (!missingTable) failed = true;
      log(missingTable ? "publishing_pages_unavailable" : "publishing_pages_failed", { kind });
    }
  } catch {
    failed = true;
    log("publishing_pages_exception", { kind });
  }

  // 3) Fechar o pedido.
  await admin.from("meta_data_deletion_requests").update({
    status: failed ? "failed" : "completed",
    pages_affected: pagesAffected,
    completed_at: failed ? null : new Date().toISOString(),
  }).eq("id", request.id);
  log(failed ? "failed" : "completed", { kind, pages_affected: pagesAffected });

  if (kind === "deauthorize") return json({ ok: true });
  return json({ url: deletionStatusUrl(code, PUBLIC_ORIGIN), confirmation_code: code });
});
