import { createClient } from "@supabase/supabase-js";
import { authorizeRequest, denyResponse } from "../_shared/authz.ts";
import { Resend } from "../_shared/resendGateway.ts";
import { sendStoreStatusEmail, type StoreStatusOrder } from "../_shared/storeOrderStatusEmail.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status,
  });

/** Avisa o cliente do estado atual da encomenda. Só para membros do workspace da encomenda. */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { orderId, newStatus } = await req.json();
    if (!orderId || !newStatus) return json({ error: "Missing required fields: orderId, newStatus" }, 400);

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: order, error: orderError } = await supabase
      .from("store_orders")
      .select("id, workspace_id, status, order_number, customer_name, customer_email, items, total, tracking_number, tracking_carrier, tracking_url")
      .eq("id", orderId)
      .maybeSingle();
    if (orderError) throw new Error(`Order lookup failed: ${orderError.message}`);

    // Sem encomenda responde o mesmo que sem acesso, para não revelar ids.
    if (!order) return denyResponse({ status: 403, error: "forbidden" }, corsHeaders);
    const auth = await authorizeRequest(supabase, req, order.workspace_id, "crm.write");
    if (!auth.ok) return denyResponse(auth, corsHeaders);

    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) return json({ sent: false, reason: "refused" });

    const result = await sendStoreStatusEmail(supabase, new Resend(resendKey), order as StoreStatusOrder, newStatus);
    console.log(`[ORDER-STATUS-EMAIL] Order ${orderId} ${newStatus}: ${result.sent ? "sent" : result.reason}`);
    return json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[ORDER-STATUS-EMAIL] Error:", msg);
    return json({ error: "internal_error" }, 500);
  }
});
