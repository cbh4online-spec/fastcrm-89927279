// Testes isolados do handler REAL de ifthenpay-callback. Chave fictícia gerada aqui; sem rede.
// A transição atómica (store_ifthenpay_confirm_payment) é simulada com a mesma regra da migração 0252,
// testada em Postgres em src/test/payments/storeIfthenpayDb.test.ts.
import { assertEquals } from "jsr:@std/assert@1";
import { db, reset, rpcs } from "./mock_supabase.ts";

const WS_A = "11111111-1111-4111-8111-111111111111";
const WS_B = "22222222-2222-4222-8222-222222222222";
const ORDER_A = "aaaaaaaa-0000-4000-8000-000000000001";
const KEY_A = crypto.randomUUID().replaceAll("-", "");
const KEY_B = crypto.randomUUID().replaceAll("-", "");

Deno.env.set("SUPABASE_URL", "http://mock.local");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "test-only");
Deno.env.delete("RESEND_API_KEY");
globalThis.fetch = (async () => new Response("{}")) as typeof fetch;
let handler!: (r: Request) => Promise<Response>;
// deno-lint-ignore no-explicit-any
(Deno as any).serve = (h: any) => { handler = h; return {} as any; };
await import("../index.ts");

let invoiceDrafts = 0;
let stockCalls = 0;
// deno-lint-ignore no-explicit-any
const T = () => db.tables as Record<string, any[]>;

function seed() {
  reset({
    ifthenpay_settings: [
      { workspace_id: WS_A, anti_phishing_key: KEY_A, is_active: true },
      { workspace_id: WS_B, anti_phishing_key: KEY_B, is_active: true },
    ],
    ifthenpay_payments: [
      { id: "pay-a", workspace_id: WS_A, ifthenpay_order_id: "LJA1", status: "pending", amount: 135, reference_type: "order", reference_id: ORDER_A, mb_entidade: "11604", mb_referencia: "123456789" },
      { id: "pay-b", workspace_id: WS_B, ifthenpay_order_id: "LJB1", status: "pending", amount: 50, reference_type: "order", reference_id: "order-b" },
    ],
    store_orders: [
      { id: ORDER_A, workspace_id: WS_A, status: "awaiting_payment", payment_provider: "ifthenpay", order_number: "LJ-0001", total: 135,
        customer_email: null, items: [{ product_id: "p1", quantity: 1, name: "Sofá", unit_price: 135 }] },
    ],
    products: [],
    ifthenpay_callback_logs: [],
  });
  invoiceDrafts = 0;
  stockCalls = 0;
  rpcs.ifthenpay_resolve_workspace_by_slug = async ({ p_slug }) => ({ data: p_slug === "loja-a" ? WS_A : p_slug === "loja-b" ? WS_B : null, error: null });
  // Mesma regra da 0252: lock + estado + valor exato + encomenda condicional.
  rpcs.store_ifthenpay_confirm_payment = async ({ p_payment_id, p_paid_amount }) => {
    const pay = T().ifthenpay_payments.find((p) => p.id === p_payment_id);
    if (!pay) return { data: { outcome: "unknown_payment" }, error: null };
    if (pay.status === "paid") return { data: { outcome: "duplicate", order_id: pay.reference_id }, error: null };
    if (p_paid_amount == null || Math.round(p_paid_amount * 100) !== Math.round(pay.amount * 100)) {
      return { data: { outcome: "amount_mismatch", expected: pay.amount }, error: null };
    }
    pay.status = "paid";
    const o = T().store_orders.find((x) => x.id === pay.reference_id && x.workspace_id === pay.workspace_id &&
      x.payment_provider === "ifthenpay" && ["awaiting_payment", "expired"].includes(x.status));
    if (!o) return { data: { outcome: "order_not_payable", order_id: pay.reference_id }, error: null };
    o.status = "paid";
    return { data: { outcome: "paid", order_id: o.id }, error: null };
  };
  rpcs.store_order_invoice_draft = async () => { invoiceDrafts++; return { data: "inv-1", error: null }; };
  rpcs.decrement_store_product_stock = async () => { stockCalls++; return { data: 0, error: null }; };
}

const call = (q: Record<string, string>) =>
  handler(new Request(`http://mock.local/ifthenpay-callback?${new URLSearchParams(q)}`));
const outcomes = () => T().ifthenpay_callback_logs.map((l) => l.outcome);

Deno.test("chave errada é rejeitada e não toca no pagamento", async () => {
  seed();
  await call({ workspace: "loja-a", key: KEY_B, orderId: "LJA1", amount: "135.00" });
  assertEquals(outcomes(), ["rejected_key"]);
  assertEquals(T().ifthenpay_payments[0].status, "pending");
  assertEquals(JSON.stringify(T().ifthenpay_callback_logs).includes(KEY_B), false);
});

Deno.test("sucesso: encomenda paga, um rascunho de fatura, chave nunca registada", async () => {
  seed();
  const r = await call({ workspace: "loja-a", key: KEY_A, orderId: "LJA1", amount: "135.00", entity: "11604", reference: "123456789" });
  assertEquals((await r.json()).status, "accepted");
  assertEquals(T().store_orders[0].status, "paid");
  assertEquals(invoiceDrafts, 1);
  assertEquals(outcomes(), ["accepted"]);
  assertEquals(JSON.stringify(T().ifthenpay_callback_logs).includes(KEY_A), false);
});

Deno.test("callback repetido (em série e em simultâneo) não repete efeitos nem faturas", async () => {
  seed();
  const q = { workspace: "loja-a", key: KEY_A, orderId: "LJA1", amount: "135.00" };
  await Promise.all([call(q), call(q), call(q)]);
  await call(q);
  assertEquals(invoiceDrafts, 1);
  assertEquals(outcomes().filter((o) => o === "accepted").length, 1);
  assertEquals(outcomes().filter((o) => o === "duplicate_ignored").length, 3);
});

Deno.test("valor diferente ou em falta é rejeitado", async () => {
  seed();
  await call({ workspace: "loja-a", key: KEY_A, orderId: "LJA1", amount: "1.00" });
  await call({ workspace: "loja-a", key: KEY_A, orderId: "LJA1" });
  assertEquals(outcomes(), ["rejected_amount", "rejected_amount"]);
  assertEquals(T().store_orders[0].status, "awaiting_payment");
  assertEquals(invoiceDrafts, 0);
});

Deno.test("referência Multibanco diferente é rejeitada", async () => {
  seed();
  await call({ workspace: "loja-a", key: KEY_A, orderId: "LJA1", amount: "135.00", reference: "999999999" });
  assertEquals(outcomes(), ["rejected_unknown_payment"]);
  assertEquals(T().ifthenpay_payments[0].status, "pending");
});

Deno.test("isolamento: a chave da loja B não confirma pagamentos da loja A", async () => {
  seed();
  // Loja B com a sua chave, mas a pedir o orderId da loja A.
  await call({ workspace: "loja-b", key: KEY_B, orderId: "LJA1", amount: "135.00" });
  assertEquals(outcomes(), ["rejected_unknown_payment"]);
  assertEquals(T().ifthenpay_payments[0].status, "pending");
  assertEquals(T().store_orders[0].status, "awaiting_payment");
});
