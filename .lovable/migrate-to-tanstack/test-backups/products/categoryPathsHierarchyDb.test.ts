import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Migração 0249 em Postgres isolado (PGlite), sem tocar em nenhuma base real.
const mig = (f: string) => readFileSync(resolve(__dirname, "../../../drizzle/migrations", f), "utf8");
const m0048 = mig("0048_restrict_category_autocreate_to_ajax.sql");
const m0246 = mig("0246_product_category_hierarchy_links.sql");
const m0249 = mig("0249_category_paths_to_hierarchy.sql");

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const C = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const P = (n: number) => `d0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

let db: PGlite;

const cat = (id: string, name: string, slug: string, parent: string | null = null, ws = WS) =>
  db.query(
    `INSERT INTO public.product_categories(id, workspace_id, name, slug, parent_id) VALUES ($1,$2,$3,$4,$5)`,
    [id, ws, name, slug, parent],
  );
const prod = (id: string, category: string | null, storeCat: string | null = null, ws = WS) =>
  db.query(
    `INSERT INTO public.products(id, workspace_id, name, category, store_category_id) VALUES ($1::uuid,$2,'P '||$1::text,$3,$4)`,
    [id, ws, category, storeCat],
  );
type Row = { category_id: string | null; nome_atual: string | null; caminho: string; nome_final: string; superior: string | null; acao: string; conflito: string | null; produtos: number };
const propose = async (apply = false, ws = WS) =>
  (await db.query<Row>(`SELECT * FROM public.propose_category_hierarchy_from_paths($1::uuid, $2)`, [ws, apply])).rows;
const catRow = async (id: string) =>
  (await db.query<{ name: string; slug: string; parent_id: string | null }>(
    `SELECT name, slug, parent_id FROM public.product_categories WHERE id = $1`, [id],
  )).rows[0];
const snapshot = async () =>
  (await db.query(`SELECT id, name, slug, parent_id FROM public.product_categories ORDER BY id`)).rows;

beforeEach(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE TABLE public.product_categories (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL, name text NOT NULL,
      slug text, parent_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL,
      is_active boolean NOT NULL DEFAULT true, store_visible boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now());
    CREATE UNIQUE INDEX idx_product_categories_ws_slug ON public.product_categories (workspace_id, slug);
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
  // 0246 contém a vista de revisão que usa members/RLS noutros testes; aqui só precisamos dos gatilhos
  await db.exec(m0246);
  await db.exec(m0249);
});

/** Dados ao estilo do Móveis Baratos: caminhos escritos no nome, todos de topo. */
async function seedPaths() {
  await cat(C(1), "Mobiliário > Sofás > Chaise Longue", "mobiliario-sofas-chaise-longue");
  await cat(C(2), "Mobiliário > Sofás > Canto", "mobiliario-sofas-canto");
  await cat(C(3), "Mobiliário > Sofás", "mobiliario-sofas");
  await cat(C(4), "Quarto > Camas", "quarto-camas");
  await cat(C(5), "Sala > Camas", "sala-camas"); // mesmo nome curto que C4
  await cat(C(6), "Cabos >10m", "cabos-10m"); // não é caminho (sem espaços dos dois lados)
  await cat(C(7), "Acessórios", "acessorios");
  await cat(C(8), "Exterior > Acessórios", "exterior-acessorios"); // nome curto já existe (C7)
  await cat(C(9), "Mobiliário antigo", "mobiliario"); // ocupa o slug «mobiliario»
  await cat(C(20), "Loja > Outra", "loja-outra", null, WS2);
  await prod(P(1), "Mobiliário > Sofás > Chaise Longue", C(1));
}

describe("0249 categorias centralizadas", () => {
  it("é idempotente", async () => {
    await expect(db.exec(m0249)).resolves.toBeDefined();
  });

  it("o texto do produto deixa de criar categorias (fora do Ajax também)", async () => {
    await cat(C(1), "Sofás", "sofas");
    await db.exec(m0246); // repõe o gatilho real depois do stub
    await prod(P(1), "Categoria Inventada");
    await prod(P(2), "sofás");
    const n = (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM public.product_categories`)).rows[0].n;
    expect(n).toBe(1);
    const rows = (await db.query<{ id: string; category: string; store_category_id: string | null }>(
      `SELECT id, category, store_category_id FROM public.products ORDER BY id`,
    )).rows;
    expect(rows[0]).toMatchObject({ category: "Categoria Inventada", store_category_id: null }); // fica por ligar
    expect(rows[1]).toMatchObject({ category: "Sofás", store_category_id: C(1) }); // existente liga
  });

  it("simulação: não grava nada e mostra o plano com os conflitos", async () => {
    await seedPaths();
    const before = await snapshot();
    const rows = await propose(false);
    expect(await snapshot()).toEqual(before);

    const by = (id: string) => rows.find((r) => r.category_id === id)!;
    expect(by(C(1))).toMatchObject({ acao: "mover_e_renomear", nome_final: "Chaise Longue", superior: "Mobiliário › Sofás", conflito: null });
    expect(Number(by(C(1)).produtos)).toBe(1);
    expect(by(C(3))).toMatchObject({ acao: "mover_e_renomear", nome_final: "Sofás", superior: "Mobiliário" });
    expect(by(C(4))).toMatchObject({ acao: "rever", conflito: "nome_curto_repetido", nome_final: "Quarto > Camas" });
    expect(by(C(5))).toMatchObject({ acao: "rever", conflito: "nome_curto_repetido" });
    expect(by(C(8))).toMatchObject({ acao: "rever", conflito: "nome_curto_ja_existe" });
    expect(rows.find((r) => r.category_id === C(6))).toBeUndefined();
    expect(rows.find((r) => r.category_id === C(20))).toBeUndefined(); // outro workspace

    const toCreate = rows.filter((r) => r.acao === "criar_superior").map((r) => r.nome_final);
    expect(toCreate).toEqual(["Mobiliário"]); // «Quarto», «Sala», «Exterior» não: os seus caminhos estão em conflito
  });

  it("aplicar: mantém ids e slugs, cria só os superiores precisos e não mexe nos conflitos", async () => {
    await seedPaths();
    await propose(true);

    const mob = (await db.query<{ id: string; slug: string; parent_id: string | null }>(
      `SELECT id, slug, parent_id FROM public.product_categories WHERE workspace_id = $1 AND name = 'Mobiliário'`, [WS],
    )).rows;
    expect(mob).toHaveLength(1);
    expect(mob[0].slug).toBe("mobiliario-2"); // «mobiliario» já estava ocupado
    expect(mob[0].parent_id).toBeNull();

    expect(await catRow(C(3))).toEqual({ name: "Sofás", slug: "mobiliario-sofas", parent_id: mob[0].id });
    expect(await catRow(C(1))).toEqual({ name: "Chaise Longue", slug: "mobiliario-sofas-chaise-longue", parent_id: C(3) });
    expect(await catRow(C(2))).toEqual({ name: "Canto", slug: "mobiliario-sofas-canto", parent_id: C(3) });

    // conflitos intactos, nada fundido nem apagado
    expect(await catRow(C(4))).toMatchObject({ name: "Quarto > Camas", parent_id: null });
    expect(await catRow(C(5))).toMatchObject({ name: "Sala > Camas", parent_id: null });
    expect(await catRow(C(8))).toMatchObject({ name: "Exterior > Acessórios", parent_id: null });
    expect(await catRow(C(20))).toMatchObject({ name: "Loja > Outra" });
    for (const n of ["Quarto", "Sala", "Exterior"]) {
      const c = (await db.query(`SELECT 1 FROM public.product_categories WHERE name = $1`, [n])).rows;
      expect(c).toHaveLength(0);
    }

    // produto continua ligado ao mesmo id; o texto acompanha o novo nome (gatilho de renomear da 0246)
    const p = (await db.query<{ category: string; store_category_id: string }>(
      `SELECT category, store_category_id FROM public.products WHERE id = $1`, [P(1)],
    )).rows[0];
    expect(p).toEqual({ category: "Chaise Longue", store_category_id: C(1) });

    // segunda execução: nada mais a fazer além dos conflitos
    const again = await propose(true);
    expect(again.every((r) => r.acao === "rever")).toBe(true);
  });

  it("superior ambíguo fica para revisão (duas categorias de topo com o mesmo nome)", async () => {
    await cat(C(1), "Jardim", "jardim-1");
    await cat(C(2), "Jardim", "jardim-2");
    await cat(C(3), "Jardim > Mesas", "jardim-mesas");
    const rows = await propose(false);
    expect(rows.find((r) => r.category_id === C(3))).toMatchObject({ acao: "rever", conflito: "superior_em_conflito" });
    expect(rows.find((r) => r.conflito === "superior_ambigua")).toBeDefined();
    await propose(true);
    expect(await catRow(C(3))).toMatchObject({ name: "Jardim > Mesas", parent_id: null });
  });

  it("usa um superior que já existe em vez de criar outro", async () => {
    await cat(C(1), "Mobiliário", "mobiliario");
    await cat(C(2), "Mobiliário > Camas", "mobiliario-camas");
    const rows = await propose(false);
    expect(rows.filter((r) => r.acao === "criar_superior")).toHaveLength(0);
    await propose(true);
    expect(await catRow(C(2))).toEqual({ name: "Camas", slug: "mobiliario-camas", parent_id: C(1) });
  });
});
