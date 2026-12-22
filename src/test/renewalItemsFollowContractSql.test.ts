/* eslint-disable @typescript-eslint/no-explicit-any -- dados de teste sem tipos gerados */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

// A migração corre numa base isolada, com as tabelas reduzidas ao que ela usa.
const migration = readFileSync(
  "supabase/migrations/20261222150000_renewal_items_follow_contract.sql",
  "utf8",
);
const WS = "00000000-0000-4000-8000-000000000001";
const USER = "00000000-0000-4000-8000-000000000002";
const C = "00000000-0000-4000-8000-0000000000c1";
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT current_setting('test.role', true) $$;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${USER}'::uuid $$;
    CREATE TYPE renewal_interval_type AS ENUM ('monthly','quarterly','semi_annual','yearly','custom');
    CREATE TYPE renewal_contract_status AS ENUM ('active','paused','cancelled','expired');
    CREATE TYPE renewal_item_status AS ENUM ('active','pending_renewal','overdue','cancelled','expired');
    CREATE TABLE workspaces (id uuid PRIMARY KEY, managed_by_workspace_id uuid);
    CREATE TABLE workspace_members (workspace_id uuid, user_id uuid, role text);
    CREATE FUNCTION is_super_admin(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
    CREATE TABLE renewal_contracts (id uuid PRIMARY KEY, workspace_id uuid, company_id uuid, contact_id uuid, status renewal_contract_status DEFAULT 'active',
      currency text DEFAULT 'EUR', next_renewal_date date, renewal_interval renewal_interval_type, total_mrr numeric(12,2) DEFAULT 0, risk_level text, dunning_attempts int DEFAULT 0,
      stripe_subscription_id text, updated_at timestamptz);
    CREATE TABLE renewal_items (id serial PRIMARY KEY, contract_id uuid, name text, qty numeric DEFAULT 1, unit_price numeric, renewal_interval renewal_interval_type,
      next_renewal_date date, status renewal_item_status DEFAULT 'active', updated_at timestamptz);
    CREATE TABLE renewal_discounts (id serial PRIMARY KEY, contract_id uuid, discount_type text, discount_value numeric, start_date date, end_date date, max_cycles int, cycles_used int DEFAULT 0, is_active boolean DEFAULT true);
    CREATE TABLE renewal_payment_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, contract_id uuid, stripe_event_id text UNIQUE, event_type text, amount numeric, currency text, stripe_invoice_id text, metadata jsonb, created_at timestamptz);
    CREATE TABLE renewal_events (id serial, workspace_id uuid, contract_id uuid, event_type text, payload_json jsonb);
  `);
  await db.exec(migration);
  await db.exec(`
    CREATE TRIGGER trg_sync_renewal_contract_mrr AFTER INSERT OR UPDATE OR DELETE ON renewal_items FOR EACH ROW EXECUTE FUNCTION sync_renewal_contract_mrr();
    CREATE TRIGGER trg_sync_mrr_on_discount AFTER INSERT OR UPDATE OR DELETE ON renewal_discounts FOR EACH ROW EXECUTE FUNCTION sync_renewal_contract_mrr();
    INSERT INTO workspaces VALUES ('${WS}', NULL);
    INSERT INTO workspace_members VALUES ('${WS}', '${USER}', 'owner');
  `);
});
afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  await db.exec(`
    SELECT set_config('test.role', 'service_role', false);
    TRUNCATE renewal_items, renewal_discounts, renewal_contracts, renewal_payment_events;
    INSERT INTO renewal_contracts (id, workspace_id, next_renewal_date, renewal_interval, stripe_subscription_id) VALUES ('${C}', '${WS}', '2026-11-29', 'monthly', 'sub_1');
    INSERT INTO renewal_items (contract_id, name, unit_price, renewal_interval, next_renewal_date, status) VALUES
      ('${C}', 'mensal', 39.90, 'monthly', '2026-07-29', 'overdue'),
      ('${C}', 'anual', 120, 'yearly', '2026-08-01', 'overdue'),
      ('${C}', 'cancelado', 50, 'monthly', '2026-07-29', 'cancelled');
  `);
});

const contract = async () =>
  (
    await db.query<any>(
      `SELECT total_mrr::float AS v, next_renewal_date::text AS d, stripe_state AS s FROM renewal_contracts WHERE id = '${C}'`,
    )
  ).rows[0];
const items = async () =>
  Object.fromEntries(
    (
      await db.query<any>(
        "SELECT name, status, next_renewal_date::text AS d FROM renewal_items",
      )
    ).rows.map((r: any) => [r.name, `${r.status} ${r.d}`]),
  );

describe("valor do contrato", () => {
  it("conta itens em atraso e converte o anual para o período do contrato", async () => {
    expect((await contract()).v).toBe(49.9);
  });
  it("muda com a periodicidade do contrato e mantém os descontos", async () => {
    await db.exec(`UPDATE renewal_contracts SET renewal_interval = 'yearly'`);
    expect((await contract()).v).toBe(598.8);
    await db.exec(
      `INSERT INTO renewal_discounts (contract_id, discount_type, discount_value, start_date) VALUES ('${C}', 'percentage', 50, '2026-01-01')`,
    );
    expect((await contract()).v).toBe(299.4);
    await db.exec("DELETE FROM renewal_discounts");
    expect((await contract()).v).toBe(598.8);
  });
});

describe("renewal_apply_period", () => {
  it("pago: avança só os itens com a periodicidade do contrato", async () => {
    await db.query("SELECT renewal_apply_period($1, '2026-12-29', true)", [C]);
    expect((await contract()).d).toBe("2026-12-29");
    expect(await items()).toEqual({
      mensal: "active 2026-12-29",
      anual: "overdue 2026-08-01",
      cancelado: "cancelled 2026-07-29",
    });
  });
  it("por pagar: avança o contrato e mantém o atraso do item", async () => {
    await db.query("SELECT renewal_apply_period($1, '2026-12-29', false)", [C]);
    expect((await items())["mensal"]).toBe("overdue 2026-07-29");
  });
  it("sem próxima renovação: limpa as datas do período pago", async () => {
    await db.query("SELECT renewal_apply_period($1, NULL, true)", [C]);
    expect((await contract()).d).toBeNull();
    expect((await items())["mensal"]).toBe("active null");
  });
});

it("o pagamento manual não marca o item anual como pago", async () => {
  await db.query(
    "SELECT renewal_register_manual_payment($1, 39.90, '2026-11-29', 'mbway', gen_random_uuid(), '2026-12-29')",
    [C],
  );
  expect(await items()).toEqual({
    mensal: "active 2026-12-29",
    anual: "overdue 2026-08-01",
    cancelado: "cancelled 2026-07-29",
  });
});

it("um utilizador não consegue alterar o estado lido no Stripe", async () => {
  await db.exec(
    `UPDATE renewal_contracts SET stripe_state = '{"status":"active"}'`,
  );
  await db.exec(
    `SELECT set_config('test.role', 'authenticated', false); UPDATE renewal_contracts SET stripe_state = '{"status":"falso"}'`,
  );
  expect((await contract()).s).toEqual({ status: "active" });
});

it("recusa movimentos e subscrições repetidas", async () => {
  const pay = `INSERT INTO renewal_payment_events (contract_id, stripe_invoice_id, event_type) VALUES ('${C}', 'in_1', 'payment_succeeded')`;
  await db.exec(pay);
  await expect(db.exec(pay)).rejects.toThrow(/invoice_type_uq/);
  await expect(
    db.exec(
      `INSERT INTO renewal_contracts (id, workspace_id, stripe_subscription_id) VALUES (gen_random_uuid(), '${WS}', 'sub_1')`,
    ),
  ).rejects.toThrow(/subscription_uq/);
});

it("as duas cópias da migração são iguais", () => {
  expect(
    readFileSync(
      "drizzle/migrations/0300_renewal_items_follow_contract.sql",
      "utf8",
    ),
  ).toBe(migration);
});
