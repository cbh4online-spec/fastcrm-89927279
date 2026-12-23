// Recebe os avisos do Stripe sobre renovações. Aqui só se valida a assinatura; o tratamento está em
// _shared/stripeRenewalWebhook.ts. Não cancela subscrições nem envia emails a clientes.
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { handleRenewalEvent } from "../_shared/stripeRenewalWebhook.ts";
import { resolveStripeKey, syncStripeContract } from "../_shared/stripeRenewalSync.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const platformKey = Deno.env.get("STRIPE_SECRET_KEY");
  const webhookSecret = Deno.env.get("STRIPE_RENEWAL_WEBHOOK_SECRET");
  if (!platformKey || !webhookSecret) {
    console.error("[RENEWAL-WEBHOOK] missing Stripe configuration");
    return json({ error: "Stripe not configured" }, 500);
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "Missing stripe-signature header" }, 400);

  const options = { apiVersion: "2025-08-27.basil" as const };
  const stripe = new Stripe(platformKey, options);
  let event: Stripe.Event;
  try {
    // Neste ambiente a validação só existe na versão assíncrona; a síncrona recusava todos os avisos.
    event = await stripe.webhooks.constructEventAsync(await req.text(), signature, webhookSecret);
  } catch (e: any) {
    console.error("[RENEWAL-WEBHOOK] invalid signature", e?.message);
    return json({ error: "Invalid signature" }, 400);
  }

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  try {
    const outcome = await handleRenewalEvent(event, {
      db,
      syncContract: async (contract) => {
        const { key } = await resolveStripeKey(db, contract.workspace_id, platformKey);
        const result = await syncStripeContract({
          db, stripe: key === platformKey ? stripe : new Stripe(key!, options), workspaceId: contract.workspace_id, contractId: contract.id,
        });
        if (result.warnings.length) console.warn("[RENEWAL-WEBHOOK] incomplete", contract.id, result.warnings.join(" | "));
        return result;
      },
    });
    console.log(`[RENEWAL-WEBHOOK] ${event.type} ${event.id}: ${outcome}`);
    return json({ received: true, outcome });
  } catch (e: any) {
    // 500 faz o Stripe repetir o aviso mais tarde.
    console.error("[RENEWAL-WEBHOOK] failed", event.type, event.id, e?.message);
    return json({ error: "processing_failed" }, 500);
  }
});
