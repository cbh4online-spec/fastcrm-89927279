import { createClient } from "npm:@supabase/supabase-js@2";
import { createEnsiMetaLeadsHandler } from "./handler.ts";
import { handleLeadAdsPayload, readWebhookConfig } from "../_shared/metaLeadAds/handler.ts";
import { normalizeIncomingMessage } from "../_shared/normalize-message.ts";
import { applyLeadOrigin, arrivalNotification, parseOriginNames } from "../_shared/metaLeadAds/origin.ts";
import { ENSI_CONFIG } from "./core.ts";

Deno.serve((request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "configuration_unavailable" }), {
      status: 503,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }

  const store = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const ensiHandler = createEnsiMetaLeadsHandler({
    store,
    notifyNewLead: async ({ metaLeadId, fullName, origin: originNames }) => {
      const { data } = await store
        .from("meta_leads")
        .select("workspace_id, lead_id")
        .eq("id", metaLeadId)
        .maybeSingle();
      if (!data?.workspace_id) return;
      const origin = await applyLeadOrigin(store, {
        leadId: data.lead_id ?? null,
        metaLeadId,
        names: parseOriginNames(originNames),
        formName: ENSI_CONFIG.formName,
        markNew: true,
      });
      const { title, message } = arrivalNotification(fullName, origin, ENSI_CONFIG.formName);
      await store.from("admin_notifications").insert({
        workspace_id: data.workspace_id,
        type: "lead",
        title,
        message,
        metadata: {
          lead_id: data.lead_id ?? null, source: "meta_lead_ads", meta_lead_id: metaLeadId,
          course: origin?.course ?? null, campaign: origin?.campaign ?? null, ad: origin?.ad ?? null, platform: origin?.platform ?? null,
        },
      });
    },
    config: {
      appSecret: Deno.env.get("ENSI_META_APP_SECRET"),
      verifyToken: Deno.env.get("ENSI_META_VERIFY_TOKEN"),
      pageAccessToken: Deno.env.get("ENSI_META_PAGE_ACCESS_TOKEN"),
    },
  });

  if (request.method !== "POST") return ensiHandler(request);

  // A app Meta só tem um endereço de webhook. O fluxo ENSI trata primeiro o seu formulário
  // (sem alterações); a seguir, o mesmo corpo assinado passa pelo fluxo genérico, que trata
  // os formulários das Páginas ligadas noutros workspaces e ignora o formulário ENSI.
  return (async () => {
    const rawBody = new Uint8Array(await request.arrayBuffer());
    const signature = request.headers.get("x-hub-signature-256");
    const ensiResponse = await ensiHandler(new Request(request.url, { method: "POST", headers: request.headers, body: rawBody }));
    // 400 do fluxo ENSI = envelope sem `changes` (mensagens do Messenger): não é erro, é para o fluxo genérico.
    if (ensiResponse.status !== 200 && ensiResponse.status !== 400) return ensiResponse;
    try {
      const generic = await handleLeadAdsPayload(
        store, readWebhookConfig((name) => Deno.env.get(name)), rawBody, signature, undefined, normalizeIncomingMessage,
      );
      // Uma falha temporária do fluxo genérico faz a Meta repetir a entrega; o resto não altera a resposta ENSI.
      if (generic.status === 503) return generic;
      if (ensiResponse.status === 400) return generic;
    } catch {
      // o fluxo genérico nunca pode fazer falhar a entrada de leads ENSI
    }
    return ensiResponse;
  })();
});
