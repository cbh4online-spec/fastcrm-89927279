// Meta Lead Ads genérico — acesso à Graph API e gravação do lead no CRM.
// Nunca regista tokens, corpos, valores de formulário ou mensagens brutas.
import {
  EXCLUDED_FORM_IDS,
  META_GRAPH_VERSION,
  type FormQuestion,
  type GraphLead,
  type LeadReference,
  isMetaId,
  mergeTags,
  metaAppSecretProof,
  normalizeLead,
  parseFormQuestions,
  parseGraphLead,
  parseMetaJson,
} from "./core.ts";
import { ORIGIN_FIELDS, applyLeadOrigin, arrivalNotification, parseOriginNames } from "./origin.ts";

// Cliente Supabase com service_role (tipado de forma solta para ser partilhável).
// deno-lint-ignore no-explicit-any
export type AdminClient = any;

export type MetaLeadAdsConfig = { appId: string | null; appSecret: string };

export type PageRow = {
  page_id: string;
  workspace_id: string;
  page_name: string | null;
  page_access_token: string | null;
  accept_all_forms: boolean;
  default_tags: string[] | null;
  is_active: boolean;
};

type FormRow = {
  form_id: string;
  page_id: string;
  workspace_id: string;
  form_name: string | null;
  questions: FormQuestion[] | null;
  enabled: boolean;
  tags: string[] | null;
};

export type LeadOutcome =
  | { kind: "accepted" | "duplicate"; metaLeadId: string | null; leadId: string | null; disposition: string }
  | { kind: "ignored"; reason: string }
  | { kind: "transient"; reason: string };

export function logMetaLeadAds(category: string, details: Record<string, string | number> = {}) {
  try {
    console.warn(JSON.stringify({ event: "meta_lead_ads", category, ...details }));
  } catch {
    // o registo nunca altera a resposta
  }
}

export type GraphResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; code: number | null; subcode: number | null };

/** Chamada à Graph API com appsecret_proof e limite de tempo; devolve só dados ou códigos de erro. */
export async function graphRequest(
  config: MetaLeadAdsConfig,
  accessToken: string,
  path: string,
  options: {
    method?: "GET" | "POST" | "DELETE";
    params?: Record<string, string>;
    /** Campos enviados no corpo (form-urlencoded) em vez da query string: textos longos, como legendas. */
    body?: Record<string, string>;
    /** Limite de tempo em milissegundos (por omissão 10 s). */
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<GraphResult> {
  const url = new URL(`https://graph.facebook.com/${META_GRAPH_VERSION}/${path}`);
  for (const [key, value] of Object.entries(options.params ?? {})) url.searchParams.set(key, value);
  url.searchParams.set("appsecret_proof", await metaAppSecretProof(config.appSecret, accessToken));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 10_000);
  try {
    const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}`, Accept: "application/json" };
    if (options.body) headers["Content-Type"] = "application/x-www-form-urlencoded";
    const response = await (options.fetchImpl ?? fetch)(url, {
      method: options.method ?? "GET",
      headers,
      ...(options.body ? { body: new URLSearchParams(options.body).toString() } : {}),
      signal: controller.signal,
    });
    const text = await response.text();
    let body: unknown = null;
    try {
      body = parseMetaJson(text);
    } catch {
      body = null;
    }
    if (!response.ok) {
      const error = (body as { error?: { code?: unknown; error_subcode?: unknown } } | null)?.error;
      const int = (value: unknown) => (typeof value === "number" && Number.isSafeInteger(value) ? value : null);
      return { ok: false, status: response.status, code: int(error?.code), subcode: int(error?.error_subcode) };
    }
    if (body === null) return { ok: false, status: 502, code: null, subcode: null };
    return { ok: true, data: body };
  } catch {
    return { ok: false, status: controller.signal.aborted ? 504 : 502, code: null, subcode: null };
  } finally {
    clearTimeout(timeout);
  }
}

/** Erros da Graph que não se resolvem a repetir: token inválido/expirado ou falta de permissão. */
export const isPermanentGraphError = (result: Extract<GraphResult, { ok: false }>) =>
  result.code === 190 || result.code === 10 || result.code === 200 || result.code === 100;

export type FormMeta = { id: string; name: string | null; status: string | null; questions: FormQuestion[] };

export function parseFormMeta(value: unknown): FormMeta | null {
  const record = value as { id?: unknown; name?: unknown; status?: unknown; questions?: unknown } | null;
  if (!record || !isMetaId(record.id)) return null;
  const text = (input: unknown, max: number) => (typeof input === "string" && input.trim() ? input.trim().slice(0, max) : null);
  return { id: record.id, name: text(record.name, 200), status: text(record.status, 40), questions: parseFormQuestions(record.questions) };
}

export async function fetchFormMeta(config: MetaLeadAdsConfig, token: string, formId: string, fetchImpl?: typeof fetch) {
  const result = await graphRequest(config, token, formId, {
    params: { fields: "id,name,status,questions{key,label,type,options{key,value}}" },
    fetchImpl,
  });
  return result.ok ? parseFormMeta(result.data) : null;
}

/** Garante a linha do formulário; formulários novos seguem a regra da Página (aceitar todos ou não). */
async function ensureForm(
  admin: AdminClient,
  config: MetaLeadAdsConfig,
  page: PageRow,
  formId: string,
  fetchImpl?: typeof fetch,
): Promise<FormRow | null> {
  const { data: existing } = await admin.from("meta_lead_forms")
    .select("form_id, page_id, workspace_id, form_name, questions, enabled, tags")
    .eq("form_id", formId).maybeSingle();
  if (existing) return existing as FormRow;

  const meta = page.page_access_token ? await fetchFormMeta(config, page.page_access_token, formId, fetchImpl) : null;
  const row = {
    form_id: formId,
    page_id: page.page_id,
    workspace_id: page.workspace_id,
    form_name: meta?.name ?? null,
    form_status: meta?.status ?? null,
    questions: meta?.questions ?? [],
    enabled: page.accept_all_forms,
  };
  const { error } = await admin.from("meta_lead_forms").upsert(row, { onConflict: "form_id", ignoreDuplicates: true });
  if (error) return null;
  const { data } = await admin.from("meta_lead_forms")
    .select("form_id, page_id, workspace_id, form_name, questions, enabled, tags")
    .eq("form_id", formId).maybeSingle();
  return (data as FormRow | null) ?? null;
}

const LEAD_FIELDS = "id,form_id,created_time,field_data,campaign_id,adset_id,ad_id";

/**
 * Trata um lead: confirma Página e formulário, vai buscar os dados à Graph API (ou usa os
 * já obtidos numa importação) e grava-o de forma idempotente através de `meta_lead_ads_ingest`.
 */
export async function processLead(
  admin: AdminClient,
  config: MetaLeadAdsConfig,
  reference: LeadReference,
  options: { prefetched?: GraphLead; fetchImpl?: typeof fetch; notify?: boolean } = {},
): Promise<LeadOutcome> {
  if (EXCLUDED_FORM_IDS.has(reference.formId)) return { kind: "ignored", reason: "excluded_form" };

  const { data: pageData, error: pageError } = await admin.from("meta_lead_pages")
    .select("page_id, workspace_id, page_name, page_access_token, accept_all_forms, default_tags, is_active")
    .eq("page_id", reference.pageId).maybeSingle();
  if (pageError) return { kind: "transient", reason: "store_failed" };
  const page = pageData as PageRow | null;
  if (!page || !page.is_active) return { kind: "ignored", reason: "page_not_connected" };
  if (!page.page_access_token) return { kind: "ignored", reason: "page_without_token" };

  const form = await ensureForm(admin, config, page, reference.formId, options.fetchImpl);
  if (!form) return { kind: "transient", reason: "store_failed" };
  if (form.page_id !== page.page_id || form.workspace_id !== page.workspace_id) return { kind: "ignored", reason: "form_page_mismatch" };
  if (!form.enabled) return { kind: "ignored", reason: "form_disabled" };

  let lead = options.prefetched ?? null;
  if (!lead) {
    const result = await graphRequest(config, page.page_access_token, reference.leadId, {
      params: { fields: LEAD_FIELDS },
      fetchImpl: options.fetchImpl,
    });
    if (result.ok === false) {
      logMetaLeadAds("graph_http", { http_status: result.status, ...(result.code !== null ? { meta_error_code: result.code } : {}) });
      // Token inválido ou sem permissão: repetir não resolve (e a Meta desligaria o webhook).
      // O lead recupera-se depois de religar a Página, com «Importar leads anteriores».
      if (isPermanentGraphError(result)) return { kind: "ignored", reason: "page_token_rejected" };
      return { kind: "transient", reason: "graph_fetch_failed" };
    }
    lead = parseGraphLead(result.data);
    if (!lead) {
      logMetaLeadAds("graph_response_schema");
      return { kind: "transient", reason: "graph_fetch_failed" };
    }
  }
  if (lead.id !== reference.leadId || lead.form_id !== reference.formId) return { kind: "ignored", reason: "graph_identity_mismatch" };

  const { normalized, fullName, hasContactData, dedupeKey, notes } = normalizeLead(lead, {
    appId: config.appId,
    pageId: page.page_id,
    pageName: page.page_name,
    formName: form.form_name,
    questions: Array.isArray(form.questions) ? form.questions : [],
  });
  if (!hasContactData) return { kind: "ignored", reason: "invalid_contact_data" };

  const created = lead.created_time ? Date.parse(lead.created_time) : NaN;
  const { data, error } = await admin.rpc("meta_lead_ads_ingest", {
    p_workspace_id: page.workspace_id,
    p_page_id: page.page_id,
    p_form_id: reference.formId,
    p_lead_id_external: reference.leadId,
    p_campaign_id: lead.campaign_id,
    p_adset_id: lead.adset_id,
    p_ad_id: lead.ad_id,
    p_raw_payload: { ...lead, dedupe_key: dedupeKey },
    p_normalized_payload: normalized,
    p_notes: notes,
    p_tags: mergeTags(page.default_tags, form.tags),
    p_received_at: Number.isFinite(created) ? new Date(created).toISOString() : new Date().toISOString(),
  });
  if (error) {
    const message = String((error as { message?: string }).message ?? "");
    if (/MLA_(INVALID|NO|MISSING)_/.test(message)) return { kind: "ignored", reason: "invalid_contact_data" };
    const code = (error as { code?: unknown }).code;
    logMetaLeadAds("store_error", typeof code === "string" && /^(PGRST\d{3}|[0-9A-Z]{5})$/.test(code) ? { code } : {});
    return { kind: "transient", reason: "store_failed" };
  }

  const result = (data ?? {}) as { status?: string; meta_lead_id?: string; lead_id?: string; disposition?: string };
  const duplicate = result.status === "duplicate";
  if (!duplicate) {
    // Nomes da campanha/anúncio num pedido à parte: se a Graph recusar, o lead já está gravado.
    let names = parseOriginNames(null);
    try {
      const namesResult = await graphRequest(config, page.page_access_token, reference.leadId, {
        params: { fields: ORIGIN_FIELDS },
        fetchImpl: options.fetchImpl,
      });
      if (namesResult.ok === true) names = parseOriginNames(namesResult.data);
      else if (namesResult.ok === false) logMetaLeadAds("graph_origin_names", { http_status: namesResult.status });
    } catch {
      // sem nomes: fica a origem pelo formulário
    }
    const origin = await applyLeadOrigin(admin, {
      leadId: result.lead_id ?? null,
      metaLeadId: result.meta_lead_id ?? null,
      names,
      formName: form.form_name,
      markNew: options.notify !== false,
    });
    if (options.notify !== false) {
      try {
        const { title, message } = arrivalNotification(fullName, origin, form.form_name);
        await admin.from("admin_notifications").insert({
          workspace_id: page.workspace_id,
          type: "lead",
          title,
          message,
          metadata: {
            lead_id: result.lead_id ?? null, source: "meta_lead_ads", meta_lead_id: result.meta_lead_id ?? null, form_id: reference.formId,
            course: origin?.course ?? null, campaign: origin?.campaign ?? null, ad: origin?.ad ?? null, platform: origin?.platform ?? null,
          },
        });
      } catch {
        // uma falha na notificação nunca bloqueia a entrada do lead
      }
    }
  }
  return {
    kind: duplicate ? "duplicate" : "accepted",
    metaLeadId: result.meta_lead_id ?? null,
    leadId: result.lead_id ?? null,
    disposition: result.disposition ?? "unknown",
  };
}
