import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0250 em Postgres isolado (PGlite), sem tocar em nenhuma base real.
const mig = (f: string) => readFileSync(resolve(__dirname, "../../../drizzle/migrations", f), "utf8");
const m0048 = mig("0048_restrict_category_autocreate_to_ajax.sql");
const m0246 = mig("0246_product_category_hierarchy_links.sql");
const m0250 = mig("0250_move_product_category.sql");

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const C = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const P1 = "d0000000-0000-4000-8000-000000000001";

let db: PGlite;
const cat = (id: string, name: string, parent: string | null, position: number, ws = WS) =>
  db.query(
    `INSERT INTO public.product_categories(id, workspace_id, name, slug, parent_id, position) VALUES ($1,$2,$3,$4,$5,$6)`,
    [id, ws, name, name.toLowerCase(), parent, position],
  );
const move = (id: string, parent: string | null, order: string[]) =>
  db.query(`SELECT public.move_product_category($1::uuid, $2::uuid, $3::uuid[])`, [id, parent, order]);
const level = async (parent: string | null) =>
  (await db.query<{ id: string; position: number }>(
    `SELECT id, position FROM public.product_categories WHERE workspace_id = $1 AND parent_id IS NOT DISTINCT FROM $2::uuid ORDER BY position`,
    [WS, parent],
  )).rows.map((r) => [r.id, r.position]);

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE TABLE public.product_categories (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, name text NOT NULL,
      slug text, parent_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL,
      position integer NOT NULL DEFAULT 0,
      is_active boolean NOT NULL DEFAULT true, store_visible boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.products (
      id uuid PRIMARY KEY, workspace_id uuid NOT NULL, name text NOT NULL, category text,
      store_category_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL);
  `);
  await db.exec(m0048);
  await db.exec(`
    CREATE OR REPLACE FUNCTION public.trg_sync_product_store_category() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
    CREATE TRIGGER products_sync_store_category BEFORE INSERT OR UPDATE OF category, store_category_id, workspace_id
      ON public.products FOR EACH ROW EXECUTE FUNCTION public.trg_sync_product_store_category();
  `);
  await db.exec(m0246);
  await db.exec(m0250);

  await cat(C(1), "Mobiliário", null, 0);
  await cat(C(2), "Camas", null, 0); // posições iguais: ordem antiga por nome
  await cat(C(3), "Sofás", C(1), 0);
  await cat(C(4), "Chaise", C(3), 0);
  await cat(C(9), "Outra", null, 0, WS2);
  await db.query(`INSERT INTO public.products(id, workspace_id, name, category, store_category_id) VALUES ($1,$2,'Sofá X','Chaise',$3)`, [P1, WS, C(4)]);
});

describe("0250 move_product_category", () => {
  it("é idempotente", async () => {
    await expect(db.exec(m0250)).resolves.toBeDefined();
  });

  it("torna subcategoria e renumera origem e destino; id, slug, nome e produtos intactos", async () => {
    await move(C(3), C(2), [C(3)]); // Sofás passa para dentro de Camas
    const sof = (await db.query<{ parent_id: string; slug: string; name: string }>(
      `SELECT parent_id, slug, name FROM public.product_categories WHERE id = $1`, [C(3)],
    )).rows[0];
    expect(sof).toEqual({ parent_id: C(2), slug: "sofás", name: "Sofás" });
    expect(await level(C(2))).toEqual([[C(3), 0]]);
    expect(await level(C(1))).toEqual([]);
    const p = (await db.query<{ category: string; store_category_id: string }>(
      `SELECT category, store_category_id FROM public.products WHERE id = $1`, [P1],
    )).rows[0];
    expect(p).toEqual({ category: "Chaise", store_category_id: C(4) });
  });

  it("torna principal e grava a ordem pedida", async () => {
    await move(C(4), null, [C(4), C(2), C(1)]);
    expect(await level(null)).toEqual([[C(4), 0], [C(2), 1], [C(1), 2]]);
    expect(await level(C(3))).toEqual([]);
  });

  it("reordena dentro do mesmo nível", async () => {
    await move(C(1), null, [C(2), C(1)]);
    expect(await level(null)).toEqual([[C(2), 0], [C(1), 1]]);
  });

  it("recusa ciclos, outro workspace e listas desatualizadas", async () => {
    await expect(move(C(1), C(4), [C(1)])).rejects.toThrow(/subcategoria desta/);
    await expect(move(C(1), C(9), [C(9), C(1)])).rejects.toThrow(/mesmo workspace/);
    await expect(move(C(1), null, [C(1)])).rejects.toThrow(/mudou entretanto/); // falta Camas
    await expect(move(C(1), null, [C(1), C(2), C(2)])).rejects.toThrow(/mudou entretanto/);
    // nada mudou depois das recusas
    expect((await db.query(`SELECT parent_id FROM public.product_categories WHERE id = $1`, [C(1)])).rows[0]).toEqual({ parent_id: null });
  });
});
