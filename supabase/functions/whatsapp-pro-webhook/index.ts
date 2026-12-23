// FastCRM WhatsApp Pro — Multi-provider webhook receiver
// URL: /functions/v1/whatsapp-pro-webhook?provider=zapi&workspace_id=...&instance_id=...&token=...
// - Só depois do token confirmado: guarda o payload raw + headers
// - Exige sempre o webhook_token da instância (whatsapp_provider_instances); sem ele → 401
// - Delega para handler específico (Z-API/Zapy: whatsapp-zapi-webhook)
// - Atualiza estado da instância (last_received / last_error)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { validateWebhook, logSecurityEvent, getRemoteIp } from "../_shared/hmac.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type ProviderInstance = {
  id: string;
  workspace_id: string;
  webhook_token: string | null;
  provider_name: string;
};

type SecurityAudit = {
  instance: ProviderInstance | null;
  provider: string;
  outcome: string;
  reason: string | null;
  remoteIp: string | null;
  payloadSize: number;
};

type AcceptedDelivery = {
  instance: ProviderInstance;
  providerParam: string;
  bodyRaw: string | null;
  headers: Record<string, string>;
};

export interface WebhookDeps {
  /** Lê a instância pelo id, ou a instância ativa mais recente do workspace. Só leitura. */
  resolveInstance: (instanceId: string | null, workspaceId: string | null) => Promise<ProviderInstance | null>;
  /** Regista a decisão de acesso (sem conteúdo da mensagem nem o token). */
  audit: (event: SecurityAudit) => Promise<void>;
  /** Guarda e processa a entrega; só é chamado depois de o token estar confirmado. */
  process: (delivery: AcceptedDelivery) => Promise<Response>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REDACTED_HEADERS = new Set(["authorization", "x-webhook-token", "apikey", "cookie"]);

function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

const defaultDeps: WebhookDeps = {
  resolveInstance: async (instanceId, workspaceId) => {
    const admin = adminClient();
    const base = admin
      .from("whatsapp_provider_instances")
      .select("id, workspace_id, webhook_token, provider_name");
    const { data, error } = instanceId
      ? await base.eq("id", instanceId).maybeSingle()
      : await base.eq("workspace_id", workspaceId!).eq("active", true)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error("instance_lookup_failed");
    return (data as ProviderInstance | null) ?? null;
  },
  audit: async (e) => {
    await logSecurityEvent(adminClient() as never, {
      workspace_id: e.instance?.workspace_id ?? null,
      provider: e.provider,
      instance_id: e.instance?.id ?? null,
      function_name: "whatsapp-pro-webhook",
      validation_mode: "token",
      outcome: e.outcome as never,
      reason: e.reason,
      remote_ip: e.remoteIp,
      payload_size: e.payloadSize,
    });
  },
  process: processDelivery,
};

function unauthorized() {
  return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
    status: 401,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/**
 * Acesso: o token da instância é sempre obrigatório. Sem instância, sem token
 * configurado na instância, sem token no pedido ou com token diferente, o
 * pedido é recusado com 401 antes de se ler o corpo ou de escrever qualquer
 * dado (antes, uma instância sem token aceitava qualquer pedido).
 */
export async function handleRequest(req: Request, deps: WebhookDeps = defaultDeps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "method_not_allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const url = new URL(req.url);
  const providerParam = (url.searchParams.get("provider") ?? "zapi").toLowerCase().slice(0, 40);
  const workspaceId = url.searchParams.get("workspace_id");
  const instanceIdParam = url.searchParams.get("instance_id");
  const tokenParam = url.searchParams.get("token") ?? req.headers.get("x-webhook-token");
  const remoteIp = getRemoteIp(req);
  const payloadSize = Number(req.headers.get("content-length") ?? 0) || 0;

  const refuse = async (instance: ProviderInstance | null, outcome: string, reason: string) => {
    try {
      await deps.audit({ instance, provider: instance?.provider_name ?? providerParam, outcome, reason, remoteIp, payloadSize });
    } catch { /* a auditoria nunca muda a resposta */ }
    return unauthorized();
  };

  const validIds = (!instanceIdParam || UUID_RE.test(instanceIdParam)) &&
    (!workspaceId || UUID_RE.test(workspaceId)) && Boolean(instanceIdParam || workspaceId);
  if (!validIds || !tokenParam?.trim()) return refuse(null, "no_signature", "missing_token_or_instance");

  let instance: ProviderInstance | null = null;
  try {
    instance = await deps.resolveInstance(instanceIdParam, workspaceId);
  } catch {
    return refuse(null, "error", "instance_lookup_failed"); // falha de leitura também recusa
  }
  if (!instance) return refuse(null, "invalid", "instance_not_found");
  if (workspaceId && instance.workspace_id !== workspaceId) return refuse(null, "invalid", "workspace_mismatch");

  const tokenValidation = await validateWebhook({
    mode: "token",
    rawBody: "",
    secret: instance.webhook_token?.trim() || null,
    signatureHeader: tokenParam,
    provider: instance.provider_name,
    functionName: "whatsapp-pro-webhook",
    workspaceId: instance.workspace_id,
    instanceId: instance.id,
    remoteIp,
    optional: false, // sem token configurado → recusado
  });
  if (!tokenValidation.ok || tokenValidation.outcome !== "valid") {
    return refuse(instance, tokenValidation.outcome, tokenValidation.reason ?? "token_rejected");
  }

  let bodyRaw: string | null = null;
  try {
    bodyRaw = await req.text();
  } catch {
    bodyRaw = null;
  }

  const headersObj: Record<string, string> = {};
  req.headers.forEach((v, k) => {
    if (REDACTED_HEADERS.has(k.toLowerCase())) return;
    headersObj[k] = v;
  });

  try {
    await deps.audit({ instance, provider: instance.provider_name, outcome: "valid", reason: null, remoteIp, payloadSize: (bodyRaw ?? "").length });
  } catch { /* noop */ }

  return deps.process({ instance, providerParam, bodyRaw, headers: headersObj });
}

Deno.serve((req) => handleRequest(req));

async function processDelivery({ instance, providerParam, bodyRaw, headers }: AcceptedDelivery): Promise<Response> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const admin = adminClient();
  const phone = extractPhone(bodyRaw);
  const eventType = extractEventType(bodyRaw);

  let logId: string | null = null;
  try {
    const { data: ins } = await admin
      .from("whatsapp_webhook_logs")
      .insert({
        workspace_id: instance.workspace_id,
        provider_instance_id: instance.id,
        provider_name: instance.provider_name,
        event_type: eventType ?? "raw_inbound",
        payload: bodyRaw ? safeJson(bodyRaw) : {},
        headers,
        processed: false,
        direction: "inbound",
        phone,
      })
      .select("id")
      .single();
    logId = ins?.id ?? null;
  } catch (_) { /* noop */ }

  // Atualizar last_received
  if (instance?.id) {
    await admin
      .from("whatsapp_provider_instances")
      .update({ webhook_last_received_at: new Date().toISOString(), webhook_last_error: null })
      .eq("id", instance.id);
  }

  // Delegar para handler do provider
  if (providerParam === "zapi" || providerParam === "zapy" || providerParam === "z_api") {
    try {
      const resp = await fetch(`${supabaseUrl}/functions/v1/whatsapp-zapi-webhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: bodyRaw ?? "{}",
      });
      const text = await resp.text();
      await markLog(admin, logId, resp.ok, resp.ok ? null : `delegate_status_${resp.status}`, safeJson(text));
      return new Response(text, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await markLog(admin, logId, false, msg, null);
      if (instance?.id) {
        await admin
          .from("whatsapp_provider_instances")
          .update({ webhook_last_error: msg })
          .eq("id", instance.id);
      }
      return ok({ ok: true, fallback: true });
    }
  }

  await markLog(admin, logId, false, `provider_${providerParam}_not_implemented`, null);
  return ok({ ok: true, message: `provider ${providerParam} not implemented yet` });
}

function ok(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function safeJson(s: string): unknown {
  try { return JSON.parse(s); } catch { return { _raw: s }; }
}

function extractPhone(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const p = o.phone ?? o.from ?? o.sender ?? null;
    return p ? String(p) : null;
  } catch { return null; }
}

function extractEventType(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (o.type) return String(o.type);
    if (o.event) return String(o.event);
    if (o.status) return `status_${String(o.status).toLowerCase()}`;
    if (o.image) return "image";
    if (o.audio) return "audio";
    if (o.video) return "video";
    if (o.document) return "document";
    if (o.text) return "text";
    return null;
  } catch { return null; }
}

async function markLog(
  // deno-lint-ignore no-explicit-any
  admin: any,
  logId: string | null,
  processed: boolean,
  error: string | null,
  normalized: unknown,
) {
  if (!logId) return;
  try {
    await admin
      .from("whatsapp_webhook_logs")
      .update({
        processed,
        error_message: error,
        normalized_payload: normalized as never,
      })
      .eq("id", logId);
  } catch (_) { /* noop */ }
}
