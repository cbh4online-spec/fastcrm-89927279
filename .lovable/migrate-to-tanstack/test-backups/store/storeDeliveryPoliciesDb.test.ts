import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0252 em Postgres isolado (PGlite), sem tocar em nenhuma base real.
const migration = readFileSync(resolve(__dirname, "../../../drizzle/migrations/0252_store_delivery_and_policies.sql"), "utf8");

const WS_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;
    GRANT USAGE ON SCHEMA public TO anon, authenticated;
    CREATE TABLE public.shipping_methods (
      id uuid PRIMARY KEY, workspace_id uuid NOT NULL, name text NOT NULL,
      base_price numeric NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true
    );
    CREATE TABLE public.store_settings (id serial PRIMARY KEY, workspace_id uuid UNIQUE NOT NULL, store_name text);
    INSERT INTO public.shipping_methods VALUES
      ('00000000-0000-4000-8000-000000000001', '${WS_A}', 'Método A', 3.95, true),
      ('00000000-0000-4000-8000-000000000002', '${WS_B}', 'Método B', 0, true);
    INSERT INTO public.store_settings (workspace_id, store_name) VALUES ('${WS_A}', 'Loja A'), ('${WS_B}', 'Loja B');
  `);
  await db.exec(migration);
});

describe("0252 entrega e condições por loja", () => {
  it("é idempotente e não altera métodos existentes (todos transporte, sem regras, mesmos preços)", async () => {
    await expect(db.exec(migration)).resolves.toBeDefined();
    const { rows } = await db.query<{ name: string; base_price: string; service_type: string; applies_to: unknown; is_active: boolean }>(
      "SELECT name, base_price::text, service_type, applies_to, is_active FROM public.shipping_methods ORDER BY name",
    );
    expect(rows).toEqual([
      { name: "Método A", base_price: "3.95", service_type: "transport", applies_to: {}, is_active: true },
      { name: "Método B", base_price: "0", service_type: "transport", applies_to: {}, is_active: true },
    ]);
    const pricing = await db.query<{ assembly_pricing: unknown }>("SELECT DISTINCT assembly_pricing FROM public.shipping_methods");
    expect(pricing.rows).toEqual([{ assembly_pricing: {} }]);
  });

  it("recusa tipos de serviço desconhecidos e regras que não são objeto", async () => {
    await expect(db.query("UPDATE public.shipping_methods SET service_type = 'drone'")).rejects.toThrow();
    await expect(db.query("UPDATE public.shipping_methods SET applies_to = '[]'::jsonb")).rejects.toThrow();
    await expect(db.query("UPDATE public.shipping_methods SET assembly_pricing = '[]'::jsonb")).rejects.toThrow();
    await expect(db.query("UPDATE public.store_settings SET store_policies = '\"x\"'::jsonb")).rejects.toThrow();
  });

  it("condições vazias por omissão; a leitura pública devolve só as da loja pedida", async () => {
    await db.query(`UPDATE public.store_settings SET store_policies = '{"ral":{"name":"Entidade A"}}' WHERE workspace_id = '${WS_A}'`);
    await db.exec("SET ROLE anon;");
    try {
      const a = await db.query<{ p: unknown }>("SELECT public.get_public_store_policies($1) AS p", [WS_A]);
      const b = await db.query<{ p: unknown }>("SELECT public.get_public_store_policies($1) AS p", [WS_B]);
      const none = await db.query<{ p: unknown }>("SELECT public.get_public_store_policies($1) AS p", [
        "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      ]);
      expect(a.rows[0].p).toEqual({ ral: { name: "Entidade A" } });
      expect(b.rows[0].p).toEqual({});
      expect(none.rows[0].p).toEqual({});
      // anon não lê a tabela diretamente
      await expect(db.query("SELECT store_policies FROM public.store_settings")).rejects.toThrow();
    } finally {
      await db.exec("RESET ROLE;");
    }
  });
});
