import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const WS_A = "00000000-0000-4000-8000-00000000000a";
const WS_B = "00000000-0000-4000-8000-00000000000b";
let db: PGlite;

/** Os mesmos campos que a create-store-checkout envia: nunca o número. */
async function insertOrder(ws: string): Promise<string | undefined> {
  const { rows } = await db.query<{ order_number: string }>(
    "INSERT INTO store_orders (workspace_id, customer_email) VALUES ($1, 'cliente@example.test') RETURNING order_number",
    [ws],
  );
  return rows[0]?.order_number;
}

describe("número das encomendas da loja (0309)", () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE TABLE workspaces (id uuid PRIMARY KEY);
      CREATE TABLE store_orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
        order_number text NOT NULL,
        customer_email text NOT NULL
      );
      INSERT INTO workspaces VALUES ('${WS_A}'), ('${WS_B}');
    `);
    await expect(insertOrder(WS_A)).rejects.toThrow(/order_number/);
    await db.exec(
      readFileSync("drizzle/migrations/0309_store_order_numbers.sql", "utf8"),
    );
  });
  afterAll(async () => {
    await db.close();
  });

  it("numera por loja, a seguir, sem o checkout enviar o número", async () => {
    expect(await insertOrder(WS_A)).toBe("1001");
    expect(await insertOrder(WS_A)).toBe("1002");
    expect(await insertOrder(WS_B)).toBe("1001");
  });

  it("respeita um número já indicado e não aceita repetidos na mesma loja", async () => {
    const sql = `INSERT INTO store_orders (workspace_id, order_number, customer_email) VALUES ('${WS_A}', 'X-1', 'c@example.test')`;
    await db.exec(sql);
    await expect(db.exec(sql)).rejects.toThrow(
      /store_orders_workspace_order_number_key/,
    );
  });
});

describe("create-store-checkout", () => {
  it("para antes da Stripe quando a encomenda não fica registada", () => {
    const code = readFileSync(
      "supabase/functions/create-store-checkout/index.ts",
      "utf8",
    );
    const guard = code.indexOf("if (orderError || !order?.id)");
    const stop = code.indexOf(
      'throw new Error("Não foi possível registar a encomenda.',
      guard,
    );
    const stripeSession = code.indexOf("createBrandedCheckoutSession(\n");
    expect(guard).toBeGreaterThan(0);
    expect(stop).toBeGreaterThan(guard);
    expect(stripeSession).toBeGreaterThan(stop);
  });
});
