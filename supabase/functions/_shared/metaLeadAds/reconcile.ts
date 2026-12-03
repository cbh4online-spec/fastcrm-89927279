// Vigilância dos leads da Meta: confirma que cada Página continua acessível e recupera leads que não
// chegaram pelo webhook (por exemplo, quando a app perdeu o acesso à Página e depois o recuperou).
// Tudo é idempotente: um lead já guardado conta como duplicado e não se repete.
import { EXCLUDED_FORM_IDS, parseGraphLead } from "./core.ts";
import { genericOwnsPageHealth } from "./pageCandidates.ts";
import { type AdminClient, type MetaLeadAdsConfig, graphRequest, isPermanentGraphError, logMetaLeadAds, processLead } from "./pipeline.ts";

/** Leads recuperadas das últimas 24 h avisam como se tivessem chegado agora; as mais antigas não. */
function isRecentLead(createdTime: string | null | undefined): boolean {
  const created = createdTime ? Date.parse(createdTime) : NaN;
  return Number.isFinite(created) && Date.now() - created < 24 * 60 * 60 * 1000;
}

export const LEAD_FIELDS = "id,form_id,created_time,field_data,campaign_id,adset_id,ad_id";
export const ALERT_REPEAT_MS = 12 * 60 * 60 * 1000;
const MAX_PAGES_PER_FORM = 5;

type GraphFailure = { ok: false; status: number; code: number | null; subcode: number | null };

export type LeadsFetch =
  | { ok: true; items: Record<string, unknown>[] }
  | { ok: false; permanent: boolean; code: number | null };

/** Leads de um formulário criados depois de `sinceUnix` (segundos), com paginação limitada. */
export async function fetchRecentLeads(
  config: MetaLeadAdsConfig,
  token: string,
  formId: string,
  sinceUnix: number,
  fetchImpl?: typeof fetch,
): Promise<LeadsFetch> {
  const items: Record<string, unknown>[] = [];
  let after: string | null = null;
  for (let page = 0; page < MAX_PAGES_PER_FORM; page += 1) {
    const params: Record<string, string> = {
      fields: LEAD_FIELDS,
      limit: "100",
      filtering: JSON.stringify([{ field: "time_created", operator: "GREATER_THAN", value: sinceUnix }]),
    };
    if (after) params.after = after;
    const result = await graphRequest(config, token, `${formId}/leads`, { params, fetchImpl });
    if (!result.ok) {
      const failure = result as GraphFailure;
      return { ok: false, permanent: isPermanentGraphError(failure), code: failure.code };
    }
    const body = result.data as { data?: unknown; paging?: { next?: unknown; cursors?: { after?: unknown } } };
    for (const item of Array.isArray(body.data) ? body.data : []) {
      if (item && typeof item === "object") items.push({ form_id: formId, ...(item as Record<string, unknown>) });
    }
    const cursor = body.paging?.cursors?.after;
    if (!body.paging?.next || typeof cursor !== "string" || !cursor) break;
    after = cursor;
  }
  return { ok: true, items };
}

export type PageHealthInput = {
  pageId: string;
  workspaceId: string;
  source: "generic" | "ensi";
  pageName: string | null;
  ok: boolean;
  errorCode: number | null;
  recovered: number;
};

/**
 * Regista o estado de uma Página e avisa a organização (sininho) quando:
 * deixa de haver acesso (repetido no máximo a cada 12 h), o acesso volta, ou foram recuperados leads.
 */
export async function recordPageHealth(admin: AdminClient, input: PageHealthInput, now = new Date()): Promise<{ alerted: boolean }> {
  const nowIso = now.toISOString();
  const { data: previous } = await admin.from("meta_lead_page_health")
    .select("status, alerted_at, failing_since, recovered_total").eq("page_id", input.pageId).maybeSingle();
  const prev = (previous ?? null) as { status?: string; alerted_at?: string | null; failing_since?: string | null; recovered_total?: number } | null;
  const label = input.pageName ? `«${input.pageName}»` : "da Meta";
  const notifications: Record<string, unknown>[] = [];
  let alertedAt = prev?.alerted_at ?? null;

  if (!input.ok) {
    const lastAlert = prev?.alerted_at ? Date.parse(prev.alerted_at) : NaN;
    const due = prev?.status !== "error" || !Number.isFinite(lastAlert) || now.getTime() - lastAlert >= ALERT_REPEAT_MS;
    if (due) {
      alertedAt = nowIso;
      notifications.push({
        workspace_id: input.workspaceId,
        type: "alert",
        title: `Os leads da Página ${label} não estão a entrar`,
        message: "A app FastCRM perdeu o acesso a esta Página no Facebook. Volte a dar acesso (Definições do Facebook → Integrações empresariais → FastCRM, ou «Ligar com o Facebook» selecionando esta Página). Os leads em falta são recuperados automaticamente depois.",
        metadata: { source: "meta_lead_ads_health", page_id: input.pageId, error_code: input.errorCode },
      });
    }
  } else if (prev?.status === "error") {
    notifications.push({
      workspace_id: input.workspaceId,
      type: "alert",
      title: `Ligação à Página ${label} reposta`,
      message: "Os leads desta Página voltaram a entrar no FastCRM.",
      metadata: { source: "meta_lead_ads_health", page_id: input.pageId },
    });
  }
  if (input.ok && input.recovered > 0) {
    notifications.push({
      workspace_id: input.workspaceId,
      type: "lead",
      title: input.recovered === 1 ? "1 lead recuperado da Meta" : `${input.recovered} leads recuperados da Meta`,
      message: `Leads da Página ${label} que não tinham chegado ao FastCRM foram agora importados.`,
      metadata: { source: "meta_lead_ads_reconcile", page_id: input.pageId, recovered: input.recovered },
    });
  }

  await admin.from("meta_lead_page_health").upsert({
    page_id: input.pageId,
    workspace_id: input.workspaceId,
    source: input.source,
    page_name: input.pageName,
    status: input.ok ? "ok" : "error",
    error_code: input.ok ? null : input.errorCode,
    checked_at: nowIso,
    ...(input.ok ? { last_ok_at: nowIso, failing_since: null } : { failing_since: prev?.status === "error" ? prev.failing_since ?? nowIso : nowIso }),
    alerted_at: input.ok ? null : alertedAt,
    recovered_total: (prev?.recovered_total ?? 0) + (input.ok ? input.recovered : 0),
    ...(input.ok && input.recovered > 0 ? { last_recovered_at: nowIso } : {}),
    updated_at: nowIso,
  }, { onConflict: "page_id" });

  for (const notification of notifications) {
    try {
      await admin.from("admin_notifications").insert(notification);
    } catch {
      logMetaLeadAds("health_notify_error");
    }
  }
  return { alerted: notifications.some((item) => item.type === "alert") };
}

export type ReconcileCounts = { recovered: number; duplicates: number; ignored: number; failed: number };

/** Formulários ativos de Páginas ligadas pelo fluxo genérico: verifica o acesso e recupera leads em falta. */
export async function reconcileGenericPages(
  admin: AdminClient,
  config: MetaLeadAdsConfig,
  options: { sinceUnix: number; workspaceId?: string; fetchImpl?: typeof fetch; now?: Date },
): Promise<{ pageId: string; ok: boolean; counts: ReconcileCounts }[]> {
  let query = admin.from("meta_lead_pages")
    .select("page_id, workspace_id, page_name, page_access_token, is_active")
    .eq("is_active", true);
  if (options.workspaceId) query = query.eq("workspace_id", options.workspaceId);
  const { data: pages } = await query;
  const results: { pageId: string; ok: boolean; counts: ReconcileCounts }[] = [];
  // A linha de saúde da Página ENSI é do fluxo ENSI (ver `genericOwnsPageHealth`): aqui só se regista no log.
  const recordHealth = async (input: PageHealthInput) => {
    if (genericOwnsPageHealth(input.pageId)) await recordPageHealth(admin, input, options.now);
    else if (!input.ok) logMetaLeadAds("generic_reserved_page_error", input.errorCode !== null ? { meta_error_code: input.errorCode } : {});
  };
  for (const page of (pages ?? []) as { page_id: string; workspace_id: string; page_name: string | null; page_access_token: string | null }[]) {
    const counts: ReconcileCounts = { recovered: 0, duplicates: 0, ignored: 0, failed: 0 };
    if (!page.page_access_token) {
      await recordHealth({ pageId: page.page_id, workspaceId: page.workspace_id, source: "generic", pageName: page.page_name, ok: false, errorCode: null, recovered: 0 });
      results.push({ pageId: page.page_id, ok: false, counts });
      continue;
    }
    const access = await graphRequest(config, page.page_access_token, page.page_id, { params: { fields: "id" }, fetchImpl: options.fetchImpl });
    if (!access.ok && isPermanentGraphError(access as GraphFailure)) {
      await recordHealth({ pageId: page.page_id, workspaceId: page.workspace_id, source: "generic", pageName: page.page_name, ok: false, errorCode: (access as GraphFailure).code, recovered: 0 });
      results.push({ pageId: page.page_id, ok: false, counts });
      continue;
    }
    if (!access.ok) {
      results.push({ pageId: page.page_id, ok: true, counts }); // falha temporária: tenta-se na próxima volta
      continue;
    }
    const { data: forms } = await admin.from("meta_lead_forms").select("form_id").eq("page_id", page.page_id).eq("enabled", true);
    let pageOk = true;
    let errorCode: number | null = null;
    for (const form of (forms ?? []) as { form_id: string }[]) {
      // O formulário ENSI é recuperado só por `reconcileEnsi` (fluxo próprio); nunca pelo genérico.
      if (EXCLUDED_FORM_IDS.has(form.form_id)) continue;
      const fetched = await fetchRecentLeads(config, page.page_access_token, form.form_id, options.sinceUnix, options.fetchImpl);
      if (fetched.ok === false) {
        if (fetched.permanent) {
          pageOk = false;
          errorCode = fetched.code;
        }
        continue;
      }
      for (const item of fetched.items) {
        const lead = parseGraphLead(item);
        if (!lead) {
          counts.ignored += 1;
          continue;
        }
        const outcome = await processLead(admin, config, { leadId: lead.id, formId: form.form_id, pageId: page.page_id }, { prefetched: lead, notify: isRecentLead(lead.created_time), fetchImpl: options.fetchImpl });
        if (outcome.kind === "accepted") counts.recovered += 1;
        else if (outcome.kind === "duplicate") counts.duplicates += 1;
        else if (outcome.kind === "ignored") counts.ignored += 1;
        else counts.failed += 1;
      }
    }
    await recordHealth({ pageId: page.page_id, workspaceId: page.workspace_id, source: "generic", pageName: page.page_name, ok: pageOk, errorCode, recovered: counts.recovered });
    results.push({ pageId: page.page_id, ok: pageOk, counts });
  }
  return results;
}

export type EnsiAdapter = {
  pageId: string;
  pageName: string;
  formId: string;
  workspaceId: string;
  token: string | null;
  config: MetaLeadAdsConfig | null;
  /** Guarda um lead do formulário ENSI pelo fluxo próprio da ENSI (sem alterações a esse fluxo). */
  ingest(item: Record<string, unknown>): Promise<"accepted" | "duplicate" | "ignored" | "transient">;
};

/** Formulário ENSI (workspace Pharliss): verifica o acesso e recupera leads em falta pelo RPC da ENSI. */
export async function reconcileEnsi(
  admin: AdminClient,
  ensi: EnsiAdapter,
  options: { sinceUnix: number; fetchImpl?: typeof fetch; now?: Date },
): Promise<{ ok: boolean; counts: ReconcileCounts; configured: boolean }> {
  const counts: ReconcileCounts = { recovered: 0, duplicates: 0, ignored: 0, failed: 0 };
  if (!ensi.token || !ensi.config) return { ok: false, counts, configured: false };
  const fetched = await fetchRecentLeads(ensi.config, ensi.token, ensi.formId, options.sinceUnix, options.fetchImpl);
  if (fetched.ok === false) {
    if (fetched.permanent) {
      await recordPageHealth(admin, { pageId: ensi.pageId, workspaceId: ensi.workspaceId, source: "ensi", pageName: ensi.pageName, ok: false, errorCode: fetched.code, recovered: 0 }, options.now);
      return { ok: false, counts, configured: true };
    }
    return { ok: true, counts, configured: true };
  }
  for (const item of fetched.items) {
    const outcome = await ensi.ingest(item);
    if (outcome === "accepted") counts.recovered += 1;
    else if (outcome === "duplicate") counts.duplicates += 1;
    else if (outcome === "ignored") counts.ignored += 1;
    else counts.failed += 1;
  }
  await recordPageHealth(admin, { pageId: ensi.pageId, workspaceId: ensi.workspaceId, source: "ensi", pageName: ensi.pageName, ok: true, errorCode: null, recovered: counts.recovered }, options.now);
  return { ok: true, counts, configured: true };
}
