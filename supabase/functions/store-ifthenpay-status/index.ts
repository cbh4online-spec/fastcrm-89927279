// Estado público de um pagamento Ifthenpay da loja (referência Multibanco / MB WAY).
// Só responde a quem tem o id da encomenda E o token aleatório devolvido no checkout,
// e só devolve o necessário para pagar (nunca chaves, nem dados de outras encomendas).
import { createClient } from "@supabase/supabase-js";
import { publicPaymentView } from "../_shared/storeIfthenpay.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  let orderId = "";
  let token = "";
  if (req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    orderId = String(b?.orderId ?? "");
    token = String(b?.token ?? "");
  } else {
    const u = new URL(req.url);
    orderId = u.searchParams.get("order") ?? "";
    token = u.searchParams.get("token") ?? "";
  }
  if (!UUID_RE.test(orderId) || !UUID_RE.test(token)) return json({ error: "not_found" }, 404);

  const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
    auth: { persistSession: false },
  });
  const { data: order } = await db
    .from("store_orders")
    .select("id, workspace_id, order_number, status, payment_expires_at")
    .eq("id", orderId)
    .eq("payment_status_token", token)
    .eq("payment_provider", "ifthenpay")
    .maybeSingle();
  if (!order) return json({ error: "not_found" }, 404);

  const { data: payment } = await db
    .from("ifthenpay_payments")
    .select("method, status, amount, currency, mb_entidade, mb_referencia, mbway_phone")
    .eq("workspace_id", order.workspace_id)
    .eq("reference_type", "order")
    .eq("reference_id", order.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return json({
    orderNumber: order.order_number,
    orderStatus: order.status,
    payment: payment ? publicPaymentView({ ...payment, expires_at: order.payment_expires_at }) : null,
  });
});
