// Meta Lead Ads genérico — webhook (verificação GET + eventos leadgen assinados).
import { isValidMetaSignature, parseMetaJson, selectLeadReferences, selectMessagingEvents } from "./core.ts";
import { type BackgroundRunner, type NormalizeMessage, processMessagingEvent } from "./messaging.ts";
import { type AdminClient, type MetaLeadAdsConfig, processLead } from "./pipeline.ts";

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export type WebhookConfig = { appId?: string | null; appSecret?: string; verifyToken?: string };

/** Lê a configuração do webhook; por omissão usa a mesma app Meta do fluxo ENSI. */
export function readWebhookConfig(env: (name: string) => string | undefined): WebhookConfig {
  return {
    appId: env("META_LEAD_ADS_APP_ID") ?? env("ENSI_META_APP_ID") ?? "2582678412103949",
    appSecret: env("META_LEAD_ADS_APP_SECRET") ?? env("ENSI_META_APP_SECRET"),
    verifyToken: env("META_LEAD_ADS_VERIFY_TOKEN") ?? env("ENSI_META_VERIFY_TOKEN"),
  };
}

/** No Supabase Edge Runtime, deixa a cópia dos anexos terminar depois de a resposta à Meta sair. */
function defaultBackgroundRunner(): BackgroundRunner | undefined {
  // deno-lint-ignore no-explicit-any
  const runtime = (globalThis as any).EdgeRuntime;
  return runtime && typeof runtime.waitUntil === "function" ? (task) => runtime.waitUntil(task) : undefined;
}

/** Trata um corpo de webhook já lido (bytes originais) com a assinatura recebida. */
export async function handleLeadAdsPayload(
  admin: AdminClient,
  config: WebhookConfig,
  rawBody: Uint8Array,
  signature: string | null,
  fetchImpl?: typeof fetch,
  /** Sem a camada da caixa de entrada, as mensagens são ignoradas e só os leads são tratados. */
  normalizeMessage?: NormalizeMessage,
  runInBackground: BackgroundRunner | undefined = defaultBackgroundRunner(),
): Promise<Response> {
  if (!config.appSecret) return json(503, { error: "configuration_unavailable" });
  if (!await isValidMetaSignature(rawBody, signature, config.appSecret)) return json(401, { error: "invalid_signature" });
  if (rawBody.byteLength > 256_000) return json(413, { error: "payload_too_large" });

  let payload: unknown;
  try {
    payload = parseMetaJson(new TextDecoder("utf-8", { fatal: true }).decode(rawBody));
  } catch {
    return json(400, { error: "invalid_payload" });
  }
  const selection = selectLeadReferences(payload);
  if (!selection.valid) return json(400, { error: "invalid_payload" });

  const pipelineConfig: MetaLeadAdsConfig = { appId: config.appId ?? null, appSecret: config.appSecret };
  let accepted = 0;
  let duplicates = 0;
  let ignored = selection.ignoredEvents + selection.invalidEvents;
  for (const reference of selection.references) {
    const outcome = await processLead(admin, pipelineConfig, reference, { fetchImpl });
    if (outcome.kind === "transient") {
      // 503 faz a Meta repetir a entrega; o que já entrou é idempotente.
      return json(503, { status: "transient_error", reason: outcome.reason, retryable: true, completed: accepted + duplicates });
    }
    if (outcome.kind === "accepted") accepted += 1;
    else if (outcome.kind === "duplicate") duplicates += 1;
    else ignored += 1;
  }
  let messages = 0;
  if (normalizeMessage) {
    for (const event of selectMessagingEvents(payload)) {
      const outcome = await processMessagingEvent(admin, pipelineConfig, event, normalizeMessage, fetchImpl, runInBackground);
      if (outcome === "transient") {
        return json(503, { status: "transient_error", reason: "message_store_failed", retryable: true, completed: accepted + duplicates + messages });
      }
      if (outcome === "stored") messages += 1;
      else if (outcome === "ignored") ignored += 1;
    }
  }
  return json(200, { status: accepted || messages ? "accepted" : duplicates ? "duplicate" : "ignored", accepted, duplicates, ignored, messages });
}

export function createMetaLeadAdsHandler(deps: { admin: AdminClient; config: WebhookConfig; fetchImpl?: typeof fetch; normalizeMessage?: NormalizeMessage }) {
  return async (request: Request): Promise<Response> => {
    if (request.method === "GET") {
      const url = new URL(request.url);
      const challenge = url.searchParams.get("hub.challenge");
      if (!deps.config.verifyToken) return json(503, { error: "configuration_unavailable" });
      if (url.searchParams.get("hub.mode") === "subscribe" && challenge
        && url.searchParams.get("hub.verify_token") === deps.config.verifyToken) {
        return new Response(challenge, { status: 200, headers: { "Cache-Control": "no-store" } });
      }
      return json(403, { error: "verification_failed" });
    }
    if (request.method !== "POST") return json(405, { error: "method_not_allowed" });
    // HMAC sobre os bytes originais; só depois se descodifica o envelope.
    const rawBody = new Uint8Array(await request.arrayBuffer());
    return handleLeadAdsPayload(deps.admin, deps.config, rawBody, request.headers.get("x-hub-signature-256"), deps.fetchImpl, deps.normalizeMessage);
  };
}
