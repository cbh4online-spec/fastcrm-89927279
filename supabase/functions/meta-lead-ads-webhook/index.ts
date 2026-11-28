// Webhook genérico de Meta Lead Ads: leads de qualquer Página ligada entram no workspace certo.
// Público (a Meta não envia JWT); cada pedido é validado pela assinatura X-Hub-Signature-256.
import { createClient } from "npm:@supabase/supabase-js@2";
import { createMetaLeadAdsHandler, readWebhookConfig } from "../_shared/metaLeadAds/handler.ts";
import { normalizeIncomingMessage } from "../_shared/normalize-message.ts";

Deno.serve((request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "configuration_unavailable" }), {
      status: 503,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return createMetaLeadAdsHandler({
    admin,
    config: readWebhookConfig((name) => Deno.env.get(name)),
    normalizeMessage: normalizeIncomingMessage,
  })(request);
});
