// Vigilância e recuperação dos leads da Meta (corre a cada 30 minutos e a pedido).
// - Confirma que cada Página ligada (e a Página ENSI do workspace Pharliss) continua acessível à app FastCRM.
// - Recupera os leads dos últimos dias que não chegaram pelo webhook (idempotente).
// - Avisa a organização no sininho quando o acesso se perde, quando volta e quando há leads recuperados.
// Chamadas aceites: agendador interno (x-cron-secret), service role, ou um gestor da organização (só a dele).
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { corsHeaders } from "../_shared/cors.ts";
import { requireAuth } from "../_shared/security.ts";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { readWebhookConfig } from "../_shared/metaLeadAds/handler.ts";
import { reconcileEnsi, reconcileGenericPages } from "../_shared/metaLeadAds/reconcile.ts";
import { ENSI_CONFIG, graphLeadSchema, normalizeEnsiLead } from "../_shared/metaLeadAds/ensiCore.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const Body = z.object({
  workspaceId: z.string().uuid().optional(),
  lookbackHours: z.number().int().min(1).max(24 * 30).optional(),
}).passthrough();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "configuration_unavailable" }, 503);
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "invalid_input" }, 400);

  // Quem pede: agendador/serviço (tudo) ou gestor de uma organização (só essa organização).
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : null;
  const cronSecret = req.headers.get("x-cron-secret");
  let internal = (Boolean(bearer) && bearer === serviceKey) || authenticateCronRequest(req) === null;
  if (!internal && cronSecret) {
    const { data: cfg } = await admin.from("_cron_config").select("value").eq("key", "meta_leads_reconcile_cron_secret").maybeSingle();
    internal = Boolean(cfg?.value) && cfg?.value === cronSecret;
  }
  let workspaceId = parsed.data.workspaceId;
  if (!internal) {
    try {
      const auth = await requireAuth(req);
      if (!workspaceId) return json({ error: "invalid_input", message: "Indique a organização." }, 400);
      const [{ data: isSuper }, { data: canManage }] = await Promise.all([
        admin.rpc("is_super_admin", { _user_id: auth.userId }),
        admin.rpc("can_manage_workspace", { _user_id: auth.userId, _workspace_id: workspaceId }),
      ]);
      if (!isSuper && !canManage) return json({ error: "forbidden", message: "Só gestores podem verificar a ligação à Meta." }, 403);
    } catch (error) {
      if (error instanceof Response) return error;
      return json({ error: "unauthorized" }, 401);
    }
  }

  const lookbackHours = parsed.data.lookbackHours ?? (internal ? 72 : 168);
  const sinceUnix = Math.floor(Date.now() / 1000) - lookbackHours * 3600;
  const webhook = readWebhookConfig((name) => Deno.env.get(name));
  const genericConfig = webhook.appSecret ? { appId: webhook.appId ?? null, appSecret: webhook.appSecret } : null;

  const summary: Record<string, unknown> = { lookbackHours };

  // Página ENSI → workspace Pharliss, pelo fluxo próprio da ENSI.
  if (!workspaceId || workspaceId === ENSI_CONFIG.workspaceId) {
    const ensiSecret = Deno.env.get("ENSI_META_APP_SECRET") ?? null;
    const ensiToken = Deno.env.get("ENSI_META_PAGE_ACCESS_TOKEN") ?? null;
    summary.ensi = await reconcileEnsi(admin, {
      pageId: ENSI_CONFIG.pageId,
      pageName: "ENSI",
      formId: ENSI_CONFIG.formId,
      workspaceId: ENSI_CONFIG.workspaceId,
      token: ensiToken,
      config: ensiSecret ? { appId: ENSI_CONFIG.appId, appSecret: ensiSecret } : null,
      ingest: async (item) => {
        const lead = graphLeadSchema.safeParse(item);
        if (!lead.success || lead.data.form_id !== ENSI_CONFIG.formId) return "ignored";
        const { normalized, hasContactData, dedupeKey } = normalizeEnsiLead(lead.data);
        if (!hasContactData) return "ignored";
        const created = lead.data.created_time ? Date.parse(lead.data.created_time) : NaN;
        const { data, error } = await admin.rpc("ensi_ingest_meta_lead", {
          p_workspace_id: ENSI_CONFIG.workspaceId,
          p_page_id: ENSI_CONFIG.pageId,
          p_form_id: ENSI_CONFIG.formId,
          p_lead_id_external: lead.data.id,
          p_campaign_id: lead.data.campaign_id ?? null,
          p_adset_id: lead.data.adset_id ?? null,
          p_ad_id: lead.data.ad_id ?? null,
          p_raw_payload: { ...lead.data, dedupe_key: dedupeKey, recovered_by: "meta-leads-reconcile" },
          p_normalized_payload: normalized,
          p_received_at: Number.isFinite(created) ? new Date(created).toISOString() : new Date().toISOString(),
        });
        if (error) return /ENSI_(INVALID|NO|MISSING)_/.test(error.message) ? "ignored" : "transient";
        return (data as { status?: string } | null)?.status === "duplicate" ? "duplicate" : "accepted";
      },
    }, { sinceUnix });
  }

  // Páginas ligadas em Meta → Formulários (todas as organizações, ou só a pedida).
  if (genericConfig) {
    summary.pages = await reconcileGenericPages(admin, genericConfig, { sinceUnix, workspaceId });
  }

  console.log(JSON.stringify({ event: "meta_leads_reconcile", internal, lookbackHours,
    ensi_recovered: (summary.ensi as { counts?: { recovered?: number } } | undefined)?.counts?.recovered ?? null,
    pages: Array.isArray(summary.pages) ? summary.pages.length : 0 }));
  return json({ ok: true, ...summary });
});
