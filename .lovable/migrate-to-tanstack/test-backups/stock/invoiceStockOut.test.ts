import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { PGlite } from "@electric-sql/pglite";

// Testa as migrações 0239 e 0240 (saída de stock na emissão da fatura) em Postgres isolado (PGlite),
// sem tocar em nenhuma base real. As tabelas têm só as colunas que a migração usa.

const migration = readFileSync(
  resolve(__dirname, "../../../drizzle/migrations/0239_invoice_stock_out.sql"),
  "utf8",
);
const migration0241 = readFileSync(
  resolve(__dirname, "../../../drizzle/migrations/0241_invoice_stock_reference_text.sql"),
  "utf8",
);
const migration0240 = readFileSync(
  resolve(__dirname, "../../../drizzle/migrations/0240_invoice_stock_physical_products.sql"),
  "utf8",
);

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS_OTHER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const P_TRACKED = "10000000-0000-4000-8000-000000000001";
const P_UNTRACKED = "10000000-0000-4000-8000-000000000002";
const P_OTHER_WS = "10000000-0000-4000-8000-000000000003";
const P_PHYSICAL = "10000000-0000-4000-8000-000000000004"; // físico, sem controlo nem stock (caso AJ-KEYPAD-W)
const P_SERVICE = "10000000-0000-4000-8000-000000000005"; // serviço sem controlo
const INV = "20000000-0000-4000-8000-000000000001";
const NC = "20000000-0000-4000-8000-000000000002";

let db: PGlite;

async function stock(productId: string): Promise<number | null> {
  const r = await db.query<{ q: number | null }>(`SELECT stock_quantity::float AS q FROM public.products WHERE id = $1`, [productId]);
  return r.rows[0].q;
}

async function movements(ref: string) {
  const r = await db.query<{ movement_type: string; quantity: number; reason: string; balance_after: number }>(
    `SELECT movement_type, quantity::float AS quantity, reason, balance_after::float AS balance_after
       FROM public.product_stock_movements WHERE reference_id = $1::text ORDER BY created_at, id`,
    [ref],
  );
  return r.rows;
}

async function createInvoice(id: string, status: string, documentType = "invoice", lines: Array<[string, number]> = [[P_TRACKED, 2]]) {
  await db.query(`INSERT INTO public.invoices(id, workspace_id, status, document_type, invoice_number) VALUES ($1, $2, $3, $4, $5)`, [
    id, WS, status, documentType, documentType === "credit_note" ? "NC 1" : "FT 1",
  ]);
  for (const [productId, qty] of lines) {
    await db.query(`INSERT INTO public.invoice_items(invoice_id, product_id, quantity) VALUES ($1, $2, $3)`, [id, productId, qty]);
  }
}

const setStatus = (id: string, status: string) =>
  db.query(`UPDATE public.invoices SET status = $2 WHERE id = $1`, [id, status]);

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE TABLE public.products (
      id uuid PRIMARY KEY, workspace_id uuid NOT NULL, product_type text NOT NULL DEFAULT 'simple',
      track_stock boolean, stock_quantity numeric,
      avg_cost numeric, last_cost numeric, direct_cost numeric, updated_at timestamptz);
    CREATE TABLE public.invoices (
      id uuid PRIMARY KEY, workspace_id uuid NOT NULL, status text NOT NULL,
      document_type text NOT NULL DEFAULT 'invoice', invoice_number text NOT NULL);
    CREATE TABLE public.invoice_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
      product_id uuid, quantity numeric NOT NULL DEFAULT 1);
    CREATE TABLE public.product_stock_movements (
      id bigserial PRIMARY KEY, workspace_id uuid NOT NULL, product_id uuid NOT NULL, variant_id uuid, location_id uuid,
      movement_type text NOT NULL CHECK (movement_type IN ('in', 'out', 'adjustment', 'reserve', 'release', 'transfer', 'return')),
      quantity integer NOT NULL,
      reason text CHECK (reason IN ('purchase', 'sale', 'manual_adjustment', 'damage', 'theft', 'return', 'correction', 'proposal_reserve', 'order_reserve', 'production', 'transfer', 'other')),
      reference_type text, reference_id text,
      notes text, unit_cost numeric(12,2), balance_after integer, created_by uuid, created_at timestamptz DEFAULT clock_timestamp());
    INSERT INTO public.products(id, workspace_id, track_stock, stock_quantity, avg_cost) VALUES
      ('${P_TRACKED}', '${WS}', true, 10, 40),
      ('${P_UNTRACKED}', '${WS}', false, 10, 40),
      ('${P_OTHER_WS}', '${WS_OTHER}', true, 10, 40);
    INSERT INTO public.products(id, workspace_id, product_type, track_stock, stock_quantity, direct_cost) VALUES
      ('${P_PHYSICAL}', '${WS}', 'physical', false, NULL, 58.05),
      ('${P_SERVICE}', '${WS}', 'simple', false, NULL, 10);
  `);
  await db.exec(migration);
  await db.exec(migration0240);
  await db.exec(migration0241);
}, 60_000);

describe("Saída de stock na emissão da fatura", () => {
  it("o rascunho não mexe no stock; emitir dá saída da quantidade vendida", async () => {
    await createInvoice(INV, "draft");
    expect(await stock(P_TRACKED)).toBe(10);
    await setStatus(INV, "sent");
    expect(await stock(P_TRACKED)).toBe(8);
    expect(await movements(INV)).toEqual([{ movement_type: "out", quantity: 2, reason: "sale", balance_after: 8 }]);
  });

  it("passar de emitida a paga não volta a dar saída", async () => {
    await createInvoice(INV, "draft");
    await setStatus(INV, "sent");
    await setStatus(INV, "partially_paid");
    await setStatus(INV, "paid");
    expect(await stock(P_TRACKED)).toBe(8);
    expect(await movements(INV)).toHaveLength(1);
  });

  it("ignora produtos não físicos sem controlo de stock e de outro workspace", async () => {
    await createInvoice(INV, "draft", "invoice", [[P_TRACKED, 1], [P_UNTRACKED, 3], [P_OTHER_WS, 4]]);
    await setStatus(INV, "sent");
    expect(await stock(P_TRACKED)).toBe(9);
    expect(await stock(P_UNTRACKED)).toBe(10);
    expect(await stock(P_OTHER_WS)).toBe(10);
  });

  it("pode ficar negativo quando não há entradas, e a anulação repõe exatamente", async () => {
    await db.exec(`UPDATE public.products SET stock_quantity = 0 WHERE id = '${P_TRACKED}'`);
    await createInvoice(INV, "draft", "invoice", [[P_TRACKED, 1]]);
    await setStatus(INV, "sent");
    expect(await stock(P_TRACKED)).toBe(-1);
    await setStatus(INV, "cancelled");
    expect(await stock(P_TRACKED)).toBe(0);
  });
});

describe("Anulação", () => {
  it("anular uma fatura emitida repõe o stock com um movimento de correção", async () => {
    await createInvoice(INV, "draft");
    await setStatus(INV, "sent");
    await setStatus(INV, "cancelled");
    expect(await stock(P_TRACKED)).toBe(10);
    const m = await movements(INV);
    expect(m.map((x) => [x.movement_type, x.quantity, x.reason])).toEqual([
      ["out", 2, "sale"],
      ["return", 2, "correction"],
    ]);
  });

  it("anular um rascunho não mexe no stock", async () => {
    await createInvoice(INV, "draft");
    await setStatus(INV, "cancelled");
    expect(await stock(P_TRACKED)).toBe(10);
    expect(await movements(INV)).toHaveLength(0);
  });

  it("repetir a anulação não repõe duas vezes", async () => {
    await createInvoice(INV, "draft");
    await setStatus(INV, "sent");
    await setStatus(INV, "cancelled");
    await setStatus(INV, "void");
    expect(await stock(P_TRACKED)).toBe(10);
    expect(await movements(INV)).toHaveLength(2);
  });
});

describe("Devolução (nota de crédito)", () => {
  it("nota de crédito emitida dá entrada das quantidades devolvidas", async () => {
    await createInvoice(INV, "draft");
    await setStatus(INV, "sent");
    await createInvoice(NC, "draft", "credit_note", [[P_TRACKED, 1]]);
    await setStatus(NC, "sent");
    expect(await stock(P_TRACKED)).toBe(9);
    expect(await movements(NC)).toEqual([{ movement_type: "return", quantity: 1, reason: "return", balance_after: 9 }]);
  });

  it("anular a nota de crédito volta a tirar a entrada", async () => {
    await createInvoice(NC, "draft", "credit_note", [[P_TRACKED, 1]]);
    await setStatus(NC, "sent");
    await setStatus(NC, "cancelled");
    expect(await stock(P_TRACKED)).toBe(10);
  });
});

describe("Documentos importados e alterações", () => {
  it("uma fatura que entra já emitida (importação) nunca mexe no stock", async () => {
    await createInvoice(INV, "sent");
    expect(await stock(P_TRACKED)).toBe(10);
    await setStatus(INV, "paid");
    await setStatus(INV, "cancelled");
    expect(await stock(P_TRACKED)).toBe(10);
    expect(await movements(INV)).toHaveLength(0);
  });

  it("proforma emitida não dá saída", async () => {
    await createInvoice(INV, "draft", "proforma");
    await setStatus(INV, "sent");
    expect(await stock(P_TRACKED)).toBe(10);
  });

  it("alterar a quantidade de uma fatura que já deu saída acerta só a diferença", async () => {
    await createInvoice(INV, "draft");
    await setStatus(INV, "sent");
    await db.exec(`UPDATE public.invoice_items SET quantity = 5 WHERE invoice_id = '${INV}'`);
    expect(await stock(P_TRACKED)).toBe(5);
    await db.exec(`DELETE FROM public.invoice_items WHERE invoice_id = '${INV}'`);
    expect(await stock(P_TRACKED)).toBe(10);
  });

  it("emitir de novo uma fatura anulada volta a dar saída uma só vez", async () => {
    await createInvoice(INV, "draft");
    await setStatus(INV, "sent");
    await setStatus(INV, "cancelled");
    await setStatus(INV, "sent");
    expect(await stock(P_TRACKED)).toBe(8);
  });
});

describe("Produtos físicos sem controlo de stock (0240)", () => {
  it("um produto físico sem controlo nem stock dá saída e fica em -1", async () => {
    await createInvoice(INV, "draft", "invoice", [[P_PHYSICAL, 1]]);
    await setStatus(INV, "sent");
    expect(await stock(P_PHYSICAL)).toBe(-1);
    expect(await movements(INV)).toEqual([{ movement_type: "out", quantity: 1, reason: "sale", balance_after: -1 }]);
  });

  it("anular a fatura repõe o produto físico a 0", async () => {
    await createInvoice(INV, "draft", "invoice", [[P_PHYSICAL, 1]]);
    await setStatus(INV, "sent");
    await setStatus(INV, "cancelled");
    expect(await stock(P_PHYSICAL)).toBe(0);
  });

  it("nota de crédito de um produto físico dá entrada com o custo do produto", async () => {
    await createInvoice(NC, "draft", "credit_note", [[P_PHYSICAL, 2]]);
    await setStatus(NC, "sent");
    expect(await stock(P_PHYSICAL)).toBe(2);
    const r = await db.query<{ c: number }>(
      `SELECT unit_cost::float AS c FROM public.product_stock_movements WHERE reference_id = $1::text`, [NC]);
    expect(r.rows[0].c).toBe(58.05);
  });

  it("produtos não físicos sem controlo continuam sem mexer no stock", async () => {
    await createInvoice(INV, "draft", "invoice", [[P_SERVICE, 1]]);
    await setStatus(INV, "sent");
    expect(await stock(P_SERVICE)).toBeNull();
    expect(await movements(INV)).toHaveLength(0);
  });

  it("rascunho e fatura importada já emitida de um produto físico não descontam", async () => {
    await createInvoice(INV, "draft", "invoice", [[P_PHYSICAL, 1]]);
    expect(await stock(P_PHYSICAL)).toBeNull();
    await createInvoice(NC, "sent", "invoice", [[P_PHYSICAL, 1]]);
    expect(await stock(P_PHYSICAL)).toBeNull();
  });
});

describe("Segurança da fatura (0241)", () => {
  it("um erro no stock nunca impede a mudança de estado da fatura", async () => {
    await createInvoice(INV, "draft", "invoice", [[P_PHYSICAL, 1]]);
    // Força um erro dentro do cálculo do stock (tabela de movimentos indisponível).
    await db.exec(`ALTER TABLE public.product_stock_movements RENAME TO psm_off`);
    await setStatus(INV, "sent");
    const r = await db.query<{ status: string }>(`SELECT status FROM public.invoices WHERE id = $1`, [INV]);
    expect(r.rows[0].status).toBe("sent");
    await db.exec(`ALTER TABLE public.psm_off RENAME TO product_stock_movements`);
  });
});
