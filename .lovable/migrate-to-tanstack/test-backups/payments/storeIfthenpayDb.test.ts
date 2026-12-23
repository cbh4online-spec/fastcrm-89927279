import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0253 em Postgres isolado (PGlite), sem tocar em nenhuma base real.
// Nota: o PGlite tem uma só ligação, por isso callbacks "simultâneos" correm em série;
// o FOR UPDATE da função é o que os serializa em produção.
const m0253 = readFileSync(
  resolve(__dirname, "../../../drizzle/migrations/0253_store_ifthenpay_payments.sql"),
  "utf8",
);

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const OWNER = "11111111-1111-4111-8111-111111111111";
const OWNER2 = "22222222-2222-4222-8222-222222222222";
const ORDER = "0a000000-0000-4000-8000-000000000001";
const ORDER2 = "0b000000-0000-4000-8000-000000000002";
const PAY = "0c000000-0000-4000-8000-000000000003";
const PAY2 = "0d000000-0000-4000-8000-000000000004";
const PRODUCT = "0e000000-0000-4000-8000-000000000005";

let db: PGlite;

type Row = Record<string, unknown>;
const one = async (sql: string, params: unknown[] = []) => (await db.query<Row>(sql, params)).rows[0];

const confirm = async (payment: string, amount: number | null, callback: Row = { orderId: "LJ1" }) =>
  (await one(`SELECT public.store_ifthenpay_confirm_payment($1, $2, $3::jsonb) AS r`, [payment, amount, JSON.stringify(callback)]))
    .r as Row;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE TABLE public.workspaces (id uuid PRIMARY KEY, owner_id uuid);
    CREATE TABLE public.workspace_members (workspace_id uuid, user_id uuid, role text);
    CREATE TABLE public.store_orders (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, order_number text,
      status text NOT NULL DEFAULT 'pending'
        CONSTRAINT store_orders_status_check CHECK (status IN ('pending','paid','processing','shipped','delivered','cancelled','refunded','failed')),
      customer_name text, customer_email text, contact_id uuid, company_id uuid,
      items jsonb NOT NULL DEFAULT '[]', subtotal numeric, shipping_cost numeric DEFAULT 0, shipping_method_name text,
      discount_amount numeric DEFAULT 0, total numeric NOT NULL, currency text DEFAULT 'EUR', payment_method text,
      notes text, paid_at timestamptz, pricing_breakdown jsonb, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
    CREATE TABLE public.ifthenpay_payments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, method text, amount numeric NOT NULL,
      currency text DEFAULT 'EUR', status text NOT NULL DEFAULT 'pending', reference_type text, reference_id uuid,
      ifthenpay_order_id text, mb_entidade text, mb_referencia text, paid_amount numeric, paid_at timestamptz,
      metadata jsonb NOT NULL DEFAULT '{}', created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
    CREATE TABLE public.ifthenpay_callback_logs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, payment_id uuid, query_params jsonb DEFAULT '{}',
      outcome text CONSTRAINT ifthenpay_callback_logs_outcome_check
        CHECK (outcome IN ('accepted','rejected_key','rejected_unknown_workspace','rejected_unknown_payment','duplicate_ignored','error')),
      error_message text, request_ip text, received_at timestamptz DEFAULT now());
    CREATE TABLE public.invoices (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, invoice_number text, document_type text,
      status text, contact_id uuid, company_id uuid, client_name text, client_email text, issue_date date, due_date date,
      tax_rate numeric, discount_amount numeric, subtotal numeric, tax_amount numeric, total numeric, amount_paid numeric,
      paid_at timestamptz, currency text, created_by uuid, notes text);
    CREATE TABLE public.invoice_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), invoice_id uuid REFERENCES public.invoices(id), product_id uuid,
      description text, quantity numeric, unit_price numeric, unit_price_precise numeric, discount_percent numeric,
      tax_rate numeric, total numeric, net_total numeric, tax_amount numeric, gross_total numeric, position integer);
    CREATE SEQUENCE inv_seq;
    CREATE FUNCTION public.generate_invoice_number(p_workspace_id uuid) RETURNS text LANGUAGE sql
      AS $$ SELECT 'FT-' || nextval('inv_seq') $$;
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  `);
  await db.query(`INSERT INTO public.workspaces VALUES ($1,$2),($3,$4)`, [WS, OWNER, WS2, OWNER2]);
  await db.query(
    `INSERT INTO public.store_orders (id, workspace_id, order_number, status, payment_method, total, shipping_cost, shipping_method_name, items, customer_email)
     VALUES ($1,$2,'LJ-0001','pending','multibanco',135.00,12.30,'Transportadora',$3,'cliente@example.test'),
            ($4,$5,'LJ-0002','pending','multibanco',50.00,0,NULL,'[]','outro@example.test')`,
    [
      ORDER, WS,
      JSON.stringify([{ product_id: PRODUCT, name: "Sofá", quantity: 2, unit_price: 61.35, tax_rate: 23,
        options: [{ label: "Tecido", value: "Linho" }] }]),
      ORDER2, WS2,
    ],
  );
  await db.exec(m0253);
  // Depois da migração, as encomendas passam a "awaiting_payment" (como o checkout faria).
  await db.query(
    `UPDATE public.store_orders SET status='awaiting_payment', payment_provider='ifthenpay', payment_expires_at = now() + interval '3 days'`,
  );
  await db.query(
    `INSERT INTO public.ifthenpay_payments (id, workspace_id, method, amount, reference_type, reference_id, ifthenpay_order_id, mb_entidade, mb_referencia)
     VALUES ($1,$2,'multibanco',135.00,'order',$3,'LJ1','11604','123456789'),
            ($4,$5,'multibanco',50.00,'order',$6,'LJ2','11604','987654321')`,
    [PAY, WS, ORDER, PAY2, WS2, ORDER2],
  );
});

describe("0253 — estados e restrições", () => {
  it("acrescenta awaiting_payment/expired à restrição existente sem perder os outros estados", async () => {
    const def = (await one(
      `SELECT pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conname='store_orders_status_check'`,
    )).d as string;
    for (const s of ["pending", "paid", "refunded", "awaiting_payment", "expired"]) expect(def).toMatch(new RegExp(`\\b${s}\\b`));
    await expect(db.query(`UPDATE public.store_orders SET status='inventado' WHERE id=$1`, [ORDER])).rejects.toThrow();
  });

  it("aceita os novos resultados nos registos de callback", async () => {
    await db.query(`INSERT INTO public.ifthenpay_callback_logs (outcome) VALUES ('rejected_amount'),('order_not_payable')`);
  });

  it("é idempotente (pode correr duas vezes)", async () => {
    await db.exec(m0253);
  });

  it("só service_role pode executar as funções", async () => {
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`SET ROLE ${role}`);
      await expect(db.query(`SELECT public.store_ifthenpay_confirm_payment($1, 135, '{}')`, [PAY])).rejects.toThrow(/permission/);
      await expect(db.query(`SELECT public.store_expire_unpaid_ifthenpay()`)).rejects.toThrow(/permission/);
      await expect(db.query(`SELECT public.store_order_invoice_draft($1)`, [ORDER])).rejects.toThrow(/permission/);
      await db.exec(`RESET ROLE`);
    }
  });

  it("não permite dois pagamentos pendentes para a mesma encomenda", async () => {
    await expect(
      db.query(`INSERT INTO public.ifthenpay_payments (workspace_id, amount, reference_type, reference_id) VALUES ($1, 1, 'order', $2)`, [WS, ORDER]),
    ).rejects.toThrow(/uq_ifthenpay_pending_order_payment/);
  });
});

describe("0253 — confirmação do pagamento", () => {
  it("sucesso: valor certo marca pagamento e encomenda como pagos", async () => {
    const r = await confirm(PAY, 135);
    expect(r).toMatchObject({ outcome: "paid", order_id: ORDER, paid_after_expiry: false });
    expect(await one(`SELECT status, paid_amount FROM public.ifthenpay_payments WHERE id=$1`, [PAY])).toMatchObject({ status: "paid" });
    const o = await one(`SELECT status, paid_at FROM public.store_orders WHERE id=$1`, [ORDER]);
    expect(o.status).toBe("paid");
    expect(o.paid_at).not.toBeNull();
  });

  it("falha: valor diferente (mesmo por 1 cêntimo) não altera nada", async () => {
    expect(await confirm(PAY, 134.99)).toMatchObject({ outcome: "amount_mismatch" });
    expect(await confirm(PAY, null)).toMatchObject({ outcome: "amount_mismatch" });
    expect((await one(`SELECT status FROM public.ifthenpay_payments WHERE id=$1`, [PAY])).status).toBe("pending");
    expect((await one(`SELECT status FROM public.store_orders WHERE id=$1`, [ORDER])).status).toBe("awaiting_payment");
  });

  it("callback repetido: a segunda e seguintes devolvem duplicate e não mexem na encomenda", async () => {
    await confirm(PAY, 135);
    const paidAt = (await one(`SELECT paid_at FROM public.store_orders WHERE id=$1`, [ORDER])).paid_at;
    const repeated = await Promise.all([confirm(PAY, 135), confirm(PAY, 135), confirm(PAY, 135)]);
    for (const r of repeated) expect(r).toMatchObject({ outcome: "duplicate", order_id: ORDER });
    expect((await one(`SELECT paid_at FROM public.store_orders WHERE id=$1`, [ORDER])).paid_at).toEqual(paidAt);
  });

  it("pagamento desconhecido", async () => {
    expect(await confirm("0f000000-0000-4000-8000-000000000009", 1)).toMatchObject({ outcome: "unknown_payment" });
  });

  it("isolamento: confirmar o pagamento de uma loja não toca na encomenda de outra", async () => {
    // Pagamento da loja 2 apontado (por erro ou ataque) para a encomenda da loja 1.
    await db.query(`DELETE FROM public.ifthenpay_payments WHERE id=$1`, [PAY]);
    await db.query(`UPDATE public.ifthenpay_payments SET reference_id=$1 WHERE id=$2`, [ORDER, PAY2]);
    expect(await confirm(PAY2, 50)).toMatchObject({ outcome: "order_not_payable", order_id: ORDER });
    expect((await one(`SELECT status FROM public.store_orders WHERE id=$1`, [ORDER])).status).toBe("awaiting_payment");
    expect((await one(`SELECT status FROM public.store_orders WHERE id=$1`, [ORDER2])).status).toBe("awaiting_payment");
  });

  it("encomenda Stripe ou já cancelada nunca é marcada como paga", async () => {
    await db.query(`UPDATE public.store_orders SET status='cancelled' WHERE id=$1`, [ORDER]);
    expect(await confirm(PAY, 135)).toMatchObject({ outcome: "order_not_payable" });
    expect((await one(`SELECT status FROM public.store_orders WHERE id=$1`, [ORDER])).status).toBe("cancelled");
  });
});

describe("0253 — expiração", () => {
  it("expira só encomendas Ifthenpay vencidas e o seu pagamento pendente", async () => {
    await db.query(`UPDATE public.store_orders SET payment_expires_at = now() - interval '1 minute' WHERE id=$1`, [ORDER]);
    expect((await one(`SELECT public.store_expire_unpaid_ifthenpay() AS n`)).n).toBe(1);
    expect((await one(`SELECT status FROM public.store_orders WHERE id=$1`, [ORDER])).status).toBe("expired");
    expect((await one(`SELECT status FROM public.ifthenpay_payments WHERE id=$1`, [PAY])).status).toBe("expired");
    expect((await one(`SELECT status FROM public.store_orders WHERE id=$1`, [ORDER2])).status).toBe("awaiting_payment");
    // Segunda passagem não faz nada.
    expect((await one(`SELECT public.store_expire_unpaid_ifthenpay() AS n`)).n).toBe(0);
  });

  it("callback depois de expirar: aceita o dinheiro e deixa nota para confirmar stock e prazo", async () => {
    await db.query(`UPDATE public.store_orders SET payment_expires_at = now() - interval '1 minute' WHERE id=$1`, [ORDER]);
    await one(`SELECT public.store_expire_unpaid_ifthenpay()`);
    expect(await confirm(PAY, 135)).toMatchObject({ outcome: "paid", paid_after_expiry: true });
    const o = await one(`SELECT status, notes FROM public.store_orders WHERE id=$1`, [ORDER]);
    expect(o.status).toBe("paid");
    expect(o.notes).toMatch(/depois de a referência expirar/);
  });

  it("não expira encomendas Stripe", async () => {
    await db.query(`UPDATE public.store_orders SET payment_provider='stripe', payment_expires_at = now() - interval '1 day'`);
    expect((await one(`SELECT public.store_expire_unpaid_ifthenpay() AS n`)).n).toBe(0);
  });
});

describe("0253 — rascunho de fatura", () => {
  it("não cria fatura para encomenda por pagar", async () => {
    expect((await one(`SELECT public.store_order_invoice_draft($1) AS id`, [ORDER])).id).toBeNull();
  });

  it("cria um rascunho com linhas sem IVA, envio e totais coerentes; chamadas repetidas devolvem o mesmo", async () => {
    await confirm(PAY, 135);
    const first = (await one(`SELECT public.store_order_invoice_draft($1) AS id`, [ORDER])).id;
    const again = await Promise.all([1, 2, 3].map(() => one(`SELECT public.store_order_invoice_draft($1) AS id`, [ORDER])));
    for (const r of again) expect(r.id).toBe(first);
    expect((await one(`SELECT count(*)::int AS n FROM public.invoices`)).n).toBe(1);

    const inv = await one(`SELECT * FROM public.invoices WHERE id=$1`, [first]);
    expect(inv).toMatchObject({ status: "draft", workspace_id: WS, store_order_id: ORDER, created_by: OWNER });
    expect(inv.notes).toMatch(/Rever cliente, NIF e IVA/);

    const items = (await db.query<Row>(`SELECT * FROM public.invoice_items WHERE invoice_id=$1 ORDER BY position`, [first])).rows;
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ product_id: PRODUCT, description: "Sofá (Tecido: Linho)" });
    expect(Number(items[0].net_total)).toBeCloseTo(99.76, 2); // 2 × 61,35 / 1,23
    expect(Number(items[0].gross_total)).toBeCloseTo(122.7, 2);
    expect(Number(items[1].gross_total)).toBeCloseTo(12.3, 2);
    // Total da fatura = total pago (122,70 + 12,30), a menos de arredondamento ao cêntimo.
    expect(Math.abs(Number(inv.total) - 135)).toBeLessThanOrEqual(0.01);
  });

  it("inclui a montagem escolhida no checkout (pricing_breakdown.assembly_lines)", async () => {
    await db.query(
      `UPDATE public.store_orders SET pricing_breakdown = $1::jsonb WHERE id = $2`,
      [JSON.stringify({ assembly_lines: [{ product_id: PRODUCT, name: "Sofá", quantity: 1, unit_price: 49.2, total: 49.2 }] }), ORDER],
    );
    await confirm(PAY, 135);
    const id = (await one(`SELECT public.store_order_invoice_draft($1) AS id`, [ORDER])).id;
    const items = (await db.query<Row>(`SELECT description, gross_total FROM public.invoice_items WHERE invoice_id=$1 ORDER BY position`, [id])).rows;
    expect(items.map((i) => i.description)).toContain("Montagem — Sofá");
    const inv = await one(`SELECT total FROM public.invoices WHERE id=$1`, [id]);
    expect(Math.abs(Number(inv.total) - (135 + 49.2))).toBeLessThanOrEqual(0.01);
  });

  it("isolamento: o rascunho fica no workspace da encomenda", async () => {
    await confirm(PAY2, 50);
    const id = (await one(`SELECT public.store_order_invoice_draft($1) AS id`, [ORDER2])).id;
    expect(await one(`SELECT workspace_id, created_by FROM public.invoices WHERE id=$1`, [id])).toMatchObject({
      workspace_id: WS2, created_by: OWNER2,
    });
  });
});
