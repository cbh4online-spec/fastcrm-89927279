// ifthenpay anti-phishing callback handler
// Public endpoint (no JWT) — validated via shared secret per workspace
//
// Expected URL format:
//   https://<project>.supabase.co/functions/v1/ifthenpay-callback
//     ?workspace=<slug>
//     &key=<anti_phishing_key>
//     &orderId=<ifthenpay_order_id>
//     &amount=<amount>
//     &requestId=<ifthenpay request id>            (mbway/cc/payshop)
//     &reference=<mb reference>                    (multibanco)
//     &entity=<mb entity>                          (multibanco)
//     &payment_datetime=<datetime>                 (optional)
//
// Always returns HTTP 200 (ifthenpay would otherwise retry forever).
// Logs every callback in ifthenpay_callback_logs for audit.

import { createClient } from "@supabase/supabase-js";
import { constantTimeEqual, redactCallbackParams } from "../_shared/ifthenpayCallback.ts";
import { parseCallbackAmount } from "../_shared/storeIfthenpay.ts";
import { runPaidSideEffects } from "../_shared/storeOrderPaid.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function ok(body: Record<string, unknown> = { ok: true }) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  // Extract query params (ifthenpay uses GET; we also accept POST for robustness)
  const url = new URL(req.url);
  const params: Record<string, string> = {};
  url.searchParams.forEach((v, k) => (params[k] = v));

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("cf-connecting-ip") ||
    null;

  const workspaceSlug = (params.workspace || "").trim().toLowerCase();
  const providedKey = params.key || "";
  const ifthenpayOrderId = params.orderId || params.id || "";
  const amountStr = params.amount || "";
  // A chave anti-phishing vem no URL: nunca a gravar (registos nem metadata).
  const safeParams = redactCallbackParams(params);

  // Helper to write a log entry (best-effort)
  async function logCallback(
    outcome: string,
    extras: { workspace_id?: string | null; payment_id?: string | null; error_message?: string | null } = {},
  ) {
    try {
      await supabase.from("ifthenpay_callback_logs").insert({
        workspace_id: extras.workspace_id ?? null,
        payment_id: extras.payment_id ?? null,
        query_params: safeParams,
        outcome,
        error_message: extras.error_message ?? null,
        request_ip: ip,
      });
    } catch (e) {
      console.error("[ifthenpay-callback] failed to write log", e);
    }
  }

  try {
    if (!workspaceSlug) {
      await logCallback("rejected_unknown_workspace", { error_message: "missing workspace param" });
      return ok({ status: "rejected" });
    }

    // Resolve workspace by slug (security definer RPC)
    const { data: workspaceId, error: resolveErr } = await supabase.rpc(
      "ifthenpay_resolve_workspace_by_slug",
      { p_slug: workspaceSlug },
    );

    if (resolveErr || !workspaceId) {
      await logCallback("rejected_unknown_workspace", {
        error_message: `slug=${workspaceSlug} not found`,
      });
      return ok({ status: "rejected" });
    }

    // Load settings
    const { data: settings, error: settingsErr } = await supabase
      .from("ifthenpay_settings")
      .select("anti_phishing_key, is_active")
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (settingsErr || !settings) {
      await logCallback("rejected_unknown_workspace", {
        workspace_id: workspaceId as string,
        error_message: "settings not found",
      });
      return ok({ status: "rejected" });
    }

    // Validate anti-phishing key (constant-time comparison)
    if (!constantTimeEqual(settings.anti_phishing_key || "", providedKey)) {
      await logCallback("rejected_key", { workspace_id: workspaceId as string });
      return ok({ status: "rejected" });
    }

    // Locate payment
    if (!ifthenpayOrderId) {
      await logCallback("rejected_unknown_payment", {
        workspace_id: workspaceId as string,
        error_message: "missing orderId",
      });
      return ok({ status: "rejected" });
    }

    const { data: payment, error: paymentErr } = await supabase
      .from("ifthenpay_payments")
      .select("id, status, workspace_id, amount, reference_type, reference_id, mb_entidade, mb_referencia")
      .eq("ifthenpay_order_id", ifthenpayOrderId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (paymentErr || !payment) {
      await logCallback("rejected_unknown_payment", {
        workspace_id: workspaceId as string,
        error_message: `orderId=${ifthenpayOrderId} not found`,
      });
      return ok({ status: "rejected" });
    }

    // Multibanco: se a Ifthenpay enviar entidade/referência, têm de ser as deste pagamento.
    const sentEntity = (params.entity || "").trim();
    const sentReference = (params.reference || "").replace(/\s/g, "");
    if (
      (sentEntity && payment.mb_entidade && sentEntity !== payment.mb_entidade) ||
      (sentReference && payment.mb_referencia && sentReference !== payment.mb_referencia)
    ) {
      await logCallback("rejected_unknown_payment", {
        workspace_id: workspaceId as string,
        payment_id: payment.id,
        error_message: "entity/reference mismatch",
      });
      return ok({ status: "rejected" });
    }

    // Encomendas da loja exigem o valor no callback; pagamentos antigos (faturas) mantêm o comportamento.
    const parsedAmount = parseCallbackAmount(amountStr);
    const paidAmount = parsedAmount ?? (payment.reference_type === "order" ? null : Number(payment.amount));

    // Transição atómica e idempotente (lock na linha do pagamento + encomenda condicional).
    const { data: confirm, error: confirmErr } = await supabase.rpc("store_ifthenpay_confirm_payment", {
      p_payment_id: payment.id,
      p_paid_amount: paidAmount,
      p_callback: safeParams,
    });
    if (confirmErr) {
      await logCallback("error", {
        workspace_id: workspaceId as string,
        payment_id: payment.id,
        error_message: confirmErr.message,
      });
      return ok({ status: "error_recorded" });
    }

    const outcome = String((confirm as any)?.outcome || "");
    const orderId = ((confirm as any)?.order_id as string | undefined) || null;
    if (outcome === "duplicate") {
      await logCallback("duplicate_ignored", { workspace_id: workspaceId as string, payment_id: payment.id });
      return ok({ status: "already_paid" });
    }
    if (outcome === "amount_mismatch") {
      await logCallback("rejected_amount", {
        workspace_id: workspaceId as string,
        payment_id: payment.id,
        error_message: `expected=${(confirm as any)?.expected} received=${amountStr || "∅"}`,
      });
      return ok({ status: "rejected" });
    }
    if (outcome === "order_not_payable" || outcome === "not_payable") {
      await logCallback("order_not_payable", {
        workspace_id: workspaceId as string,
        payment_id: payment.id,
        error_message: outcome === "not_payable" ? `payment status=${(confirm as any)?.status}` : `order=${orderId}`,
      });
      return ok({ status: "recorded_for_review" });
    }
    if (outcome !== "paid") {
      await logCallback("error", { workspace_id: workspaceId as string, payment_id: payment.id, error_message: outcome });
      return ok({ status: "error_recorded" });
    }

    await logCallback("accepted", { workspace_id: workspaceId as string, payment_id: payment.id });

    // Só quem ganhou a transição chega aqui: efeitos da encomenda paga uma única vez.
    if (orderId) {
      try {
        const { data: order } = await supabase
          .from("store_orders")
          .select("*")
          .eq("id", orderId)
          .eq("workspace_id", workspaceId)
          .single();
        if (order) {
          await runPaidSideEffects(supabase as any, SUPABASE_URL, SERVICE_ROLE_KEY, workspaceId as string, order, {
            provider: "ifthenpay",
            reference: ifthenpayOrderId,
          });
        }
      } catch (e) {
        console.error("[ifthenpay-callback] paid side effects failed (non-blocking)", e instanceof Error ? e.message : e);
      }
      // Rascunho de fatura para rever (um por encomenda; índice único impede duplicados).
      const { error: invErr } = await supabase.rpc("store_order_invoice_draft", { p_order_id: orderId });
      if (invErr) console.error("[ifthenpay-callback] invoice draft failed (non-blocking)", invErr.message);
    }

    return ok({ status: "accepted" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[ifthenpay-callback] internal error", msg);
    await logCallback("error", { error_message: msg });
    // Always 200 to prevent retries flooding logs; we already recorded the error
    return ok({ status: "error_recorded", fallback: true });
  }
});
