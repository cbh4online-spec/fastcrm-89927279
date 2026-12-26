import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const WS = "00000000-0000-4000-8000-00000000000a";
const PRODUCT = "00000000-0000-4000-8000-0000000000b1";
let db: PGlite;

async function buy(status: string, stock: number, quantity: number) {
  await db.query(
    "UPDATE products SET stock_status = $1::stock_status, stock_quantity = $2",
    [status, stock],
  );
  await db.query("SELECT decrement_store_product_stock($1, $2, $3)", [
    WS,
    PRODUCT,
    quantity,
  ]);
  const { rows } = await db.query<{
    stock_quantity: number;
    stock_status: string;
  }>("SELECT stock_quantity, stock_status FROM products");
  return rows[0];
}

describe("baixa de stock de uma encomenda paga (0311)", () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE TYPE stock_status AS ENUM ('available', 'limited', 'backorder', 'out_of_stock');
      CREATE TABLE products (
        id uuid PRIMARY KEY, workspace_id uuid NOT NULL,
        stock_quantity integer, track_stock boolean,
        stock_status stock_status DEFAULT 'available'
      );
      INSERT INTO products VALUES ('${PRODUCT}', '${WS}', 5, true, 'available');
    `);
    await db.exec(
      readFileSync(
        "drizzle/migrations/0054_store_atomic_stock_decrement.sql",
        "utf8",
      ),
    );
    await expect(buy("available", 5, 2)).rejects.toThrow(/stock_status/);
    await db.exec(
      readFileSync(
        "drizzle/migrations/0311_store_stock_decrement_status.sql",
        "utf8",
      ),
    );
  });
  afterAll(async () => {
    await db.close();
  });

  it("desconta as unidades e marca como esgotado quando chega a zero", async () => {
    expect(await buy("available", 5, 2)).toEqual({
      stock_quantity: 3,
      stock_status: "available",
    });
    expect(await buy("available", 2, 5)).toEqual({
      stock_quantity: 0,
      stock_status: "out_of_stock",
    });
  });

  it("respeita o estado escolhido pela loja enquanto houver unidades", async () => {
    expect((await buy("limited", 5, 1))?.stock_status).toBe("limited");
    expect((await buy("out_of_stock", 5, 1))?.stock_status).toBe("available");
  });
});
