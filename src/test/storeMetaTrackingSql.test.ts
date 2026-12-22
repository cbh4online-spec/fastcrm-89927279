import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const ws = "00000000-0000-4000-8000-0000000000a1";
const other = "00000000-0000-4000-8000-0000000000b1";
const admin = "00000000-0000-4000-8000-0000000000d1";
const product = "00000000-0000-4000-8000-0000000000e1";
const orderId = (n: number) => `00000000-0000-4000-8000-0000000000f${n}`;
const token = "EAAB" + "x".repeat(40);
let db: PGlite;

async function as<T>(
  role: string,
  user: string | null,
  sql: string,
): Promise<T> {
  await db.exec(
    `SET ROLE ${role}; SELECT set_config('test.uid', '${user ?? ""}', false);`,
  );
  try {
    return (await db.query<{ r: T }>(sql)).rows[0]!.r;
  } finally {
    await db.exec("RESET ROLE");
  }
}

describe("medição da Meta por loja (SQL)", () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
      CREATE TABLE workspaces (id uuid PRIMARY KEY);
      CREATE TABLE store_settings (workspace_id uuid UNIQUE NOT NULL, facebook_pixel_id text, facebook_capi_token text, updated_at timestamptz);
      CREATE TABLE products (id uuid PRIMARY KEY, workspace_id uuid, sku text);
      CREATE TABLE store_orders (id uuid PRIMARY KEY, workspace_id uuid, status text, total numeric, currency text, paid_at timestamptz, items jsonb, customer_email text);
      CREATE FUNCTION is_workspace_manager_or_admin(_workspace_id uuid, _user_id uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT _workspace_id = '${ws}' AND _user_id = '${admin}' $$;
      INSERT INTO workspaces VALUES ('${ws}'), ('${other}');
      INSERT INTO store_settings (workspace_id, facebook_capi_token) VALUES ('${other}', ' antigo ');
      INSERT INTO products VALUES ('${product}', '${ws}', 'AJ-HUB2');
      INSERT INTO store_orders VALUES
        ('${orderId(1)}', '${ws}', 'paid', 205.9, 'eur', now(), '[{"product_id":"${product}","sku":"HUB-PRETO","quantity":2,"unit_price":100},{"product_id":"sem-ficha","quantity":1,"unit_price":5.9}]', 'ana@exemplo.pt'),
        ('${orderId(2)}', '${ws}', 'awaiting_payment', 50, 'EUR', NULL, '[]', 'x@y.pt'),
        ('${orderId(3)}', '${ws}', 'delivered', 50, 'EUR', now() - interval '3 days', '[]', 'x@y.pt');
    `);
    const migration = readFileSync(
      "drizzle/migrations/0302_store_meta_tracking.sql",
      "utf8",
    );
    await db.exec(migration);
    await db.exec(migration); // aplicar duas vezes não pode falhar nem perder dados
  });
  afterAll(() => db.close());

  it("tira o token da tabela que os membros podem ler", async () => {
    const { rows } = await db.query(
      `SELECT c.capi_token, s.facebook_capi_token FROM store_meta_credentials c JOIN store_settings s USING (workspace_id)`,
    );
    expect(rows).toEqual([{ capi_token: "antigo", facebook_capi_token: null }]);
    for (const role of ["anon", "authenticated"]) {
      await expect(
        as(role, admin, "SELECT capi_token AS r FROM store_meta_credentials"),
      ).rejects.toThrow(/permission denied/);
      await expect(
        as(role, admin, "SELECT fbp AS r FROM store_order_meta_signals"),
      ).rejects.toThrow(/permission denied/);
    }
  });

  it("guarda, mantém e remove o token sem nunca o devolver", async () => {
    const save = (pixel: string, t: string) =>
      as<Record<string, unknown>>(
        "authenticated",
        admin,
        `SELECT set_store_meta_tracking('${ws}', '${pixel}', ${t}) AS r`,
      );
    expect(await save(" 840827740778371 ", `'${token}'`)).toEqual({
      pixel_id: "840827740778371",
      has_capi_token: true,
    });
    expect(await save("840827740778371", "NULL")).toEqual({
      pixel_id: "840827740778371",
      has_capi_token: true,
    });
    expect(await save("", "''")).toEqual({
      pixel_id: "",
      has_capi_token: false,
    });
    await expect(save("abc", "NULL")).rejects.toThrow(/só tem números/);
    await expect(save("840827740778371", "'curto'")).rejects.toThrow(
      /não é válido/,
    );
  });

  it("só o gestor da própria loja lê ou altera as definições", async () => {
    await expect(
      as(
        "authenticated",
        admin,
        `SELECT set_store_meta_tracking('${other}', '840827740778371') AS r`,
      ),
    ).rejects.toThrow(/Sem permissão/);
    await expect(
      as(
        "authenticated",
        other,
        `SELECT get_store_meta_tracking('${ws}') AS r`,
      ),
    ).rejects.toThrow(/Sem permissão/);
    await expect(
      as("anon", null, `SELECT get_store_meta_tracking('${ws}') AS r`),
    ).rejects.toThrow(/permission denied/);
  });

  it("só dá os valores da compra depois de paga, com o SKU do produto e sem dados pessoais", async () => {
    const signal = (n: number) =>
      as<Record<string, unknown>>(
        "anon",
        null,
        `SELECT get_store_order_purchase_signal('${orderId(n)}') AS r`,
      );
    expect(await signal(1)).toEqual({
      paid: true,
      value: 205.9,
      currency: "EUR",
      contents: [
        {
          id: "AJ-HUB2",
          product_id: "00000000-0000-4000-8000-0000000000e1",
          quantity: 2,
          item_price: 100,
        },
        {
          id: "sem-ficha",
          product_id: "sem-ficha",
          quantity: 1,
          item_price: 5.9,
        },
      ],
    });
    expect(await signal(2)).toEqual({ paid: false });
    expect(await signal(3)).toEqual({ paid: false });
    expect(await signal(9)).toEqual({ paid: false });
  });
});
