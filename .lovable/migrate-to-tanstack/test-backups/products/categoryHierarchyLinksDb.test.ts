import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0246 em Postgres isolado (PGlite), sem tocar em nenhuma base real.
const mig = (f: string) => readFileSync(resolve(__dirname, "../../../drizzle/migrations", f), "utf8");
const resolver = mig("0048_restrict_category_autocreate_to_ajax.sql");
const migration = mig("0246_product_category_hierarchy_links.sql");

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const MEMBER = "11111111-1111-4111-8111-111111111111";
const C = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const P = (n: number) => `d0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

let db: PGlite;

const cat = (id: string, name: string, parent: string | null = null, ws = WS, at = "2026-01-01") =>
  db.query(
    `INSERT INTO public.product_categories(id, workspace_id, name, parent_id, created_at) VALUES ($1,$2,$3,$4,$5)`,
    [id, ws, name, parent, at],
  );
const prod = async (id: string, category: string | null, storeCat: string | null = null, ws = WS) => {
  await db.query(
    `INSERT INTO public.products(id, workspace_id, name, category, store_category_id) VALUES ($1::uuid,$2,'P '||$1::text,$3,$4)`,
    [id, ws, category, storeCat],
  );
};
const row = async (id: string) =>
  (await db.query<{ category: string | null; store_category_id: string | null }>(
    `SELECT category, store_category_id FROM public.products WHERE id = $1`, [id],
  )).rows[0];
const count = async (sql: string) => Number((await db.query<{ n: number }>(sql)).rows[0].n);

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE TABLE public.members (user_id uuid, workspace_id uuid);
    CREATE TABLE public.product_categories (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, name text NOT NULL,
      slug text, parent_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL,
      is_active boolean NOT NULL DEFAULT true, store_visible boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE public.products (
      id uuid PRIMARY KEY, workspace_id uuid NOT NULL, name text NOT NULL, category text,
      store_category_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL);
    ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
    CREATE POLICY members_all ON public.products FOR ALL TO authenticated
      USING (workspace_id IN (SELECT workspace_id FROM public.members WHERE user_id = auth.uid()))
      WITH CHECK (workspace_id IN (SELECT workspace_id FROM public.members WHERE user_id = auth.uid()));
    ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
    CREATE POLICY members_all ON public.product_categories FOR ALL TO authenticated
      USING (workspace_id IN (SELECT workspace_id FROM public.members WHERE user_id = auth.uid()));
    GRANT SELECT, UPDATE ON public.products, public.product_categories TO authenticated;
    GRANT SELECT ON public.members TO authenticated;
    INSERT INTO public.members VALUES ('${MEMBER}', '${WS}');
  `);
  await db.exec(resolver);
  // Gatilho dos produtos (criado na 0025; a função é substituída pela 0246)
  await db.exec(`
    CREATE OR REPLACE FUNCTION public.trg_sync_product_store_category() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
    CREATE TRIGGER products_sync_store_category BEFORE INSERT OR UPDATE OF category, store_category_id, workspace_id
      ON public.products FOR EACH ROW EXECUTE FUNCTION public.trg_sync_product_store_category();
  `);
  await db.exec(migration);
});

describe("0246 categorias: hierarquia, ligação e revisão", () => {
  it("é idempotente", async () => {
    await expect(db.exec(migration)).resolves.toBeDefined();
  });

  it("cria subcategorias e recusa ciclos, a própria e mães de outro workspace", async () => {
    await cat(C(1), "Mobiliário");
    await cat(C(2), "Sofás", C(1));
    await cat(C(3), "Chaise Longue", C(2));
    await cat(C(9), "Outra", null, WS2);
    await expect(db.query(`UPDATE public.product_categories SET parent_id = $1 WHERE id = $1`, [C(1)])).rejects.toThrow(/si própria/);
    await expect(db.query(`UPDATE public.product_categories SET parent_id = $1 WHERE id = $2`, [C(3), C(1)])).rejects.toThrow(/subcategoria desta/);
    await expect(cat(C(4), "Intrusa", C(9))).rejects.toThrow(/mesmo workspace/);
    // mudar de mãe para outro ramo válido funciona
    await cat(C(5), "Salas");
    await db.query(`UPDATE public.product_categories SET parent_id = $1 WHERE id = $2`, [C(5), C(2)]);
    expect((await db.query<{ parent_id: string }>(`SELECT parent_id FROM public.product_categories WHERE id = $1`, [C(2)])).rows[0].parent_id).toBe(C(5));
  });

  it("escolha por id liga à categoria certa mesmo com nomes repetidos", async () => {
    await cat(C(1), "Sofás");
    await cat(C(2), "Acessórios", C(1), WS, "2026-01-01");
    await cat(C(3), "Camas");
    await cat(C(4), "Acessórios", C(3), WS, "2026-02-01");
    await prod(P(1), "Acessórios", C(4));
    expect(await row(P(1))).toEqual({ category: "Acessórios", store_category_id: C(4) });
    // gravar de novo com o mesmo id e o mesmo nome não salta para a outra «Acessórios»
    await db.query(`UPDATE public.products SET category = 'acessórios', store_category_id = $1 WHERE id = $2`, [C(4), P(1)]);
    expect(await row(P(1))).toEqual({ category: "Acessórios", store_category_id: C(4) });
  });

  it("limpar a categoria desliga o produto; id de outro workspace é recusado", async () => {
    await cat(C(1), "Camas");
    await cat(C(9), "Outra", null, WS2);
    await prod(P(1), "Camas");
    expect((await row(P(1))).store_category_id).toBe(C(1));
    await db.query(`UPDATE public.products SET category = NULL, store_category_id = NULL WHERE id = $1`, [P(1)]);
    expect(await row(P(1))).toEqual({ category: null, store_category_id: null });
    await db.query(`UPDATE public.products SET store_category_id = $1 WHERE id = $2`, [C(9), P(1)]);
    expect((await row(P(1))).store_category_id).toBeNull();
  });

  it("renomear a categoria atualiza o texto dos produtos ligados, sem mudar a ligação", async () => {
    await cat(C(1), "Sofas");
    await prod(P(1), "Sofas");
    await db.query(`UPDATE public.product_categories SET name = 'Sofás' WHERE id = $1`, [C(1)]);
    expect(await row(P(1))).toEqual({ category: "Sofás", store_category_id: C(1) });
  });

  describe("textos já guardados", () => {
    beforeEach(async () => {
      await cat(C(1), "Camas");
      await cat(C(2), "Acessórios");
      await cat(C(3), "Acessórios", C(1));
      // produtos antigos sem ligação (gatilho desligado para simular dados anteriores;
      // fora do Ajax o resolver antigo criaria «Sofás - Canto» sozinho)
      await db.exec(`ALTER TABLE public.products DISABLE TRIGGER products_sync_store_category;`);
      await prod(P(1), "camas ");
      await prod(P(2), "Acessórios");
      await prod(P(3), "Sofás - Canto");
      await prod(P(4), null);
      await db.exec(`INSERT INTO public.products(id, workspace_id, name, category, store_category_id) VALUES ('${P(5)}', '${WS}', 'P5', 'Nome antigo', '${C(1)}');
        ALTER TABLE public.products ENABLE TRIGGER products_sync_store_category;`);
      await cat(C(9), "Camas", null, WS2);
      await prod(P(9), "Camas", C(9), WS2);
    });

    it("a revisão classifica sem adivinhar", async () => {
      const r = await db.query<{ product_id: string; motivo: string; suggested_category_id: string | null }>(
        `SELECT product_id, motivo, suggested_category_id FROM public.product_category_link_review WHERE workspace_id = $1 ORDER BY product_id`, [WS],
      );
      expect(r.rows).toEqual([
        { product_id: P(1), motivo: "correspondencia_unica", suggested_category_id: C(1) },
        { product_id: P(2), motivo: "ambigua", suggested_category_id: null },
        { product_id: P(3), motivo: "sem_correspondencia", suggested_category_id: null },
        { product_id: P(5), motivo: "texto_diferente", suggested_category_id: null },
      ]);
    });

    it("simulação não altera nada; aplicar liga só a correspondência única e nada é apagado", async () => {
      const before = await count(`SELECT count(*)::int AS n FROM public.products`);
      const dry = await db.query<{ product_id: string; applied: boolean }>(
        `SELECT product_id, applied FROM public.link_products_to_categories_by_exact_name($1)`, [WS],
      );
      expect(dry.rows).toEqual([{ product_id: P(1), applied: false }]);
      expect((await row(P(1))).store_category_id).toBeNull();

      const run = await db.query<{ product_id: string; applied: boolean }>(
        `SELECT product_id, applied FROM public.link_products_to_categories_by_exact_name($1, true)`, [WS],
      );
      expect(run.rows).toEqual([{ product_id: P(1), applied: true }]);
      expect(await row(P(1))).toEqual({ category: "Camas", store_category_id: C(1) });
      expect((await row(P(2))).store_category_id).toBeNull(); // ambígua fica para revisão
      expect(await row(P(3))).toEqual({ category: "Sofás - Canto", store_category_id: null });
      expect(await row(P(5))).toEqual({ category: "Nome antigo", store_category_id: C(1) });
      expect(await row(P(9))).toEqual({ category: "Camas", store_category_id: C(9) }); // outro workspace intacto
      expect(await count(`SELECT count(*)::int AS n FROM public.products`)).toBe(before);
      expect(await count(`SELECT count(*)::int AS n FROM public.product_categories`)).toBe(4); // nenhuma criada
    });

    it("respeita as permissões: só vê e altera o próprio workspace", async () => {
      await db.exec(`SET ROLE authenticated; SELECT set_config('test.uid', '${MEMBER}', false);`);
      try {
        const seen = await db.query<{ workspace_id: string }>(`SELECT DISTINCT workspace_id FROM public.product_category_link_review`);
        expect(seen.rows.map((r) => r.workspace_id)).toEqual([WS]);
        const other = await db.query(`SELECT * FROM public.link_products_to_categories_by_exact_name($1, true)`, [WS2]);
        expect(other.rows).toHaveLength(0);
      } finally {
        await db.exec(`RESET ROLE;`);
      }
      expect(await row(P(9))).toEqual({ category: "Camas", store_category_id: C(9) });
    });
  });
});
