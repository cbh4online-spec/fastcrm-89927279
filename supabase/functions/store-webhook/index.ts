import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { runPaidSideEffects } from "../_shared/storeOrderPaid.ts";
import { shippingPostalCheck } from "../_shared/storeShipping.ts";
import {
  STORE_WEBHOOK_EVENTS,
  decideAction,
  validateSessionAgainstOrder,
  canTransition,
  PAYABLE_FROM_STATUSES,
} from "../_shared/storeWebhookLogic.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const logStep = (step: string, details?: unknown) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STORE-WEBHOOK] ${step}${detailsStr}`);
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// A verificação de assinatura não chama a API Stripe; a chave aqui nunca é usada.
const verifier = new Stripe("sk_signature_verification_only", { apiVersion: "2025-08-27.basil" });
const cryptoProvider = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabaseClient = createClient(supabaseUrl, supabaseKey);

  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "missing_signature" }, 400);

  // Só para escolher o segredo do workspace; nada é aplicado antes da assinatura válida.
  let candidateWs: string | undefined;
  try {
    candidateWs = JSON.parse(body)?.data?.object?.metadata?.workspace_id;
  } catch {
    return json({ error: "invalid_payload" }, 400);
  }
  if (!candidateWs || !UUID_RE.test(candidateWs)) return json({ error: "unknown_workspace" }, 400);

  const { data: cfg } = await supabaseClient
    .from("workspace_stripe_config")
    .select("store_webhook_secret_encrypted, is_active")
    .eq("workspace_id", candidateWs)
    .eq("is_active", true)
    .maybeSingle();

  if (!cfg?.store_webhook_secret_encrypted) {
    logStep("Rejected: store webhook secret not configured", { workspaceId: candidateWs });
    return json({ error: "store_webhook_not_configured" }, 400);
  }

  let event: Stripe.Event;
  try {
    event = await verifier.webhooks.constructEventAsync(
      body, signature, cfg.store_webhook_secret_encrypted, undefined, cryptoProvider,
    );
  } catch {
    logStep("Rejected: invalid signature", { workspaceId: candidateWs });
    return json({ error: "invalid_signature" }, 400);
  }

  if (!(STORE_WEBHOOK_EVENTS as readonly string[]).includes(event.type)) {
    return json({ received: true, ignored: event.type });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const workspaceId = session.metadata?.workspace_id;
  if (workspaceId !== candidateWs || session.metadata?.source !== "store") {
    return json({ received: true, ignored: "not_store_session" });
  }

  const action = decideAction(event.type, session as any);
  logStep("Verified event", { type: event.type, eventId: event.id, sessionId: session.id, action });
  if (action === "ignore") return json({ received: true, ignored: "no_action" });

  // Idempotência por evento + workspace
  const { error: dupErr } = await supabaseClient.from("store_webhook_events").insert({
    workspace_id: workspaceId, stripe_event_id: event.id, event_type: event.type,
    store_order_id: UUID_RE.test(session.metadata?.store_order_id || "") ? session.metadata!.store_order_id : null,
  });
  if (dupErr) {
    if ((dupErr as any).code === "23505") {
      // Se o primeiro processamento ainda não terminou (outcome nulo), pedir nova tentativa
      // ao Stripe: se esse processamento falhar, o pagamento não fica perdido.
      const { data: prev } = await supabaseClient.from("store_webhook_events")
        .select("outcome").eq("workspace_id", workspaceId).eq("stripe_event_id", event.id).maybeSingle();
      if (prev && prev.outcome == null) return json({ error: "event_in_progress" }, 409);
      return json({ received: true, duplicate: true });
    }
    logStep("Event log insert failed", { message: dupErr.message });
    return json({ error: "event_log_failed" }, 500);
  }
  const setOutcome = (outcome: string) =>
    supabaseClient.from("store_webhook_events").update({ outcome })
      .eq("workspace_id", workspaceId).eq("stripe_event_id", event.id);

  try {
    const { data: order, error: orderErr } = await supabaseClient
      .from("store_orders")
      .select("id, workspace_id, status, total, currency, stripe_session_id")
      .eq("workspace_id", workspaceId)
      .eq("stripe_session_id", session.id)
      .maybeSingle();
    // Erro de leitura ≠ encomenda inexistente: devolver 500 para o Stripe repetir.
    if (orderErr) throw orderErr;

    if (!order) { await setOutcome("order_not_found"); return json({ received: true, outcome: "order_not_found" }); }

    const valid = validateSessionAgainstOrder(session as any, order as any, workspaceId);
    if (!valid.ok) {
      logStep("Rejected: session/order mismatch", { orderId: order.id, reason: valid.reason });
      await setOutcome(`rejected:${valid.reason}`);
      return json({ received: true, outcome: valid.reason });
    }

    if (action === "keep_pending") {
      await supabaseClient.from("store_orders")
        .update({ stripe_payment_intent_id: (session.payment_intent as string) || null, updated_at: new Date().toISOString() })
        .eq("id", order.id).eq("workspace_id", workspaceId).eq("status", "pending");
      await setOutcome("pending_async");
      return json({ received: true, outcome: "pending" });
    }

    if (!canTransition(order.status, action)) {
      await setOutcome(`noop:${order.status}`);
      return json({ received: true, outcome: "already_" + order.status });
    }

    if (action === "mark_failed") {
      const { data: rows } = await supabaseClient.from("store_orders")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("id", order.id).eq("workspace_id", workspaceId)
        .in("status", PAYABLE_FROM_STATUSES as unknown as string[])
        .select("id");
      await setOutcome(rows?.length ? "failed" : "noop:race");
      return json({ received: true, outcome: "failed" });
    }

    // mark_paid — transição atómica condicional; só um evento consegue a linha.
    const ship = (session as any).collected_information?.shipping_details ?? (session as any).shipping_details;
    const { data: paidRows, error: payErr } = await supabaseClient.from("store_orders")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        stripe_payment_intent_id: (session.payment_intent as string) || null,
        ...(ship?.address ? { shipping_address: {
          name: ship.name, line1: ship.address.line1, line2: ship.address.line2, city: ship.address.city,
          state: ship.address.state, postal_code: ship.address.postal_code, country: ship.address.country,
          ...shippingPostalCheck(session.metadata?.shipping_postal_code, ship.address.postal_code),
        } } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id).eq("workspace_id", workspaceId)
      .in("status", PAYABLE_FROM_STATUSES as unknown as string[])
      .select();
    if (payErr) throw payErr;
    if (!paidRows || paidRows.length !== 1) {
      await setOutcome("noop:race");
      return json({ received: true, outcome: "already_processed" });
    }

    await setOutcome("paid");
    logStep("Order marked as paid", { orderId: order.id });
    await runPaidSideEffects(supabaseClient, supabaseUrl, supabaseKey, workspaceId, paidRows[0], {
      provider: "stripe",
      reference: (session.payment_intent as string) || null,
    });
    return json({ received: true, outcome: "paid" });
  } catch (error) {
    // Liberta o registo para o Stripe poder repetir (a transição condicional impede duplicados).
    await supabaseClient.from("store_webhook_events").delete()
      .eq("workspace_id", workspaceId).eq("stripe_event_id", event.id).is("outcome", null);
    logStep("ERROR", { message: error instanceof Error ? error.message : String(error) });
    return json({ error: "processing_failed" }, 500);
  }
});
