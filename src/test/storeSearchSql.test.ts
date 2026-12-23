import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { Blob as NodeBlob } from "node:buffer";
import { readFileSync } from "node:fs";

const ws = "00000000-0000-4000-8000-0000000000a1";
const other = "00000000-0000-4000-8000-0000000000b1";
const id = (n: number) =>
  `00000000-0000-4000-8000-0000000001${String(n).padStart(2, "0")}`;
const cat = (n: number) =>
  `00000000-0000-4000-8000-0000000002${String(n).padStart(2, "0")}`;
let db: PGlite;

/** [n, nome, sku, marca, categoria, descrição] */
const products: [number, string, string, string, number, string][] = [
  [1, "Adaptador de mastro para Câmaras", "PFB732P", "Dahua", 2, "Alumínio"],
  [
    2,
    "Câmara IP bullet 8 MP Wi-Fi",
    "DS-2CD2087G2",
    "Hikvision",
    1,
    "Visão noturna",
  ],
  [
    3,
    "Câmara dome 12MP",
    "DS-2CD2147G2",
    "Hikvision",
    1,
    "Com carcaça metálica",
  ],
  [
    4,
    "Central de alarme Ajax Hub 2 – Preto",
    "AJ-HUB2-B",
    "Ajax",
    3,
    "Central",
  ],
  [
    5,
    "Suporte Ajax para Hub",
    "AJ-BRACKET",
    "Ajax",
    3,
    "Compatível com AJ-HUB2-B",
  ],
  [6, "Sirene exterior sem fios", "SIR-01", "Ajax", 3, "Aviso sonoro"],
  [7, "Detetor de fumo", "FP-01", "Ajax", 3, "Fumo e calor"],
  [8, "Disco rígido 4TB", "HD4TB", "Western", 4, "Para gravadores"],
  [9, "Botão de pânico", "BTN-01", "Ajax", 3, "Emergência"],
  [10, "Videoporteiro IP", "VP-01", "Akuvox", 5, "Com ecrã"],
  [11, "Detetor de movimento", "MP-01", "Ajax", 3, "Interior"],
];

async function search(
  term: string,
  limit: number | null = null,
  workspace = ws,
) {
  const { rows } = await db.query<{ product_id: string }>(
    "SELECT product_id FROM search_public_store_products($1, $2, $3)",
    [workspace, term, limit],
  );
  return rows.map((r) => Number(r.product_id.slice(-2)));
}

describe("pesquisa da loja (SQL)", () => {
  beforeAll(async () => {
    // O Blob do jsdom não tem arrayBuffer(), usado para carregar a extensão.
    vi.stubGlobal("Blob", NodeBlob);
    db = new PGlite({ extensions: { unaccent } });
    await db.exec(`
      CREATE EXTENSION unaccent;
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
      CREATE TABLE workspaces (id uuid PRIMARY KEY);
      INSERT INTO workspaces VALUES ('${ws}'), ('${other}');
      CREATE FUNCTION get_user_workspace_ids() RETURNS SETOF uuid LANGUAGE sql STABLE AS $$ SELECT '${ws}'::uuid WHERE auth.uid() IS NOT NULL $$;
      CREATE FUNCTION is_super_admin(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
      CREATE FUNCTION is_workspace_manager_or_admin(_w uuid, _u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT _w = '${ws}' AND _u IS NOT NULL $$;
      CREATE TABLE product_categories (id uuid, workspace_id uuid, name text);
      CREATE TABLE product_tags (product_id uuid, workspace_id uuid, tag text);
      CREATE TABLE product_variants (product_id uuid, workspace_id uuid, sku text, is_active boolean);
      CREATE TABLE public_store_products (id uuid, workspace_id uuid, name text, sku text, barcode text, saft_product_code text,
        brand text, short_description text, store_category_id uuid, tags text[], store_featured boolean, store_sort_order integer,
        status text DEFAULT 'active', ai_commerce_gate_blocked boolean DEFAULT false);
      INSERT INTO product_categories VALUES ('${cat(1)}', '${ws}', 'Câmaras'), ('${cat(2)}', '${ws}', 'Suportes de câmaras'),
        ('${cat(3)}', '${ws}', 'Alarmes'), ('${cat(4)}', '${ws}', 'Armazenamento'), ('${cat(5)}', '${ws}', 'Videoporteiros');
      INSERT INTO product_variants VALUES ('${id(6)}', '${ws}', 'SIR-01-RED', true);
      INSERT INTO product_tags VALUES ('${id(9)}', '${ws}', 'idosos');
    `);
    for (const [n, name, sku, brand, c, description] of products) {
      await db.query(
        "INSERT INTO public_store_products (id, workspace_id, name, sku, brand, store_category_id, short_description) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [id(n), ws, name, sku, brand, cat(c), description],
      );
    }
    const migration = readFileSync(
      "drizzle/migrations/0307_store_search_typos_relevance.sql",
      "utf8",
    );
    await db.exec(migration);
    await db.exec(migration); // aplicar duas vezes não pode falhar
  });
  afterAll(async () => {
    vi.unstubAllGlobals();
    await db.close();
  });

  it("mostra primeiro o que o produto é e só depois para o que serve", async () => {
    const result = await search("câmara");
    expect(result.at(-1)).toBe(1);
    expect(result).toEqual(expect.arrayContaining([1, 2, 3]));
  });

  it("ignora acentos, ordem das palavras, plurais e a grafia antiga", async () => {
    expect((await search("camaras")).sort()).toEqual(
      (await search("câmara")).sort(),
    );
    expect(await search("fumo detector")).toEqual([7]);
    expect(await search("sirenes")).toEqual([6]);
    expect(await search("botões de panico")).toEqual([9]);
  });

  it("encontra referências com e sem separadores, a exata primeiro", async () => {
    expect((await search("AJ-HUB2-B"))[0]).toBe(4);
    expect((await search("ajhub2b"))[0]).toBe(4);
    expect(await search("ds2cd2147")).toEqual([3]);
    expect(await search("SIR-01-RED")).toEqual([6]);
    expect(await search("idosos")).toEqual([9]);
  });

  it("trata medidas e hífenes sem misturar números", async () => {
    expect(await search("camara 8mp")).toEqual([2]);
    expect(await search("camara 2mp")).toEqual([]);
    expect(await search("wifi")).toEqual([2]);
    expect(await search("hub2")).toContain(4);
    expect(await search("caça")).toEqual([]); // «carcaça» não conta
  });

  it("corrige erros de escrita só quando não há resultados", async () => {
    expect((await search("hikvison")).sort()).toEqual([2, 3]);
    expect((await search("ajxa")).sort()).toEqual(
      (await search("ajax")).sort(),
    );
    expect((await search("camra")).sort()).toEqual([1, 2, 3]);
    expect(await search("dectetor movimento")).toEqual([11]);
    expect(await search("zzzzzz")).toEqual([]);
  });

  it("usa os sinónimos de cada loja, incluindo os de várias palavras", async () => {
    expect(await search("disco duro")).toEqual([]);
    await db.query(
      "INSERT INTO store_search_synonyms (workspace_id, term, equivalents) VALUES ($1, 'Disco duro', '{disco rígido}'), ($1, 'intercomunicador', '{videoporteiro}')",
      [ws],
    );
    expect(await search("disco duro 4tb")).toEqual([8]);
    expect(await search("intercomunicador ip")).toEqual([10]);
    expect(await search("disco duro", null, other)).toEqual([]);
  });

  it("aguenta texto estranho e respeita o limite", async () => {
    for (const term of [
      "",
      " ",
      "(((",
      "a+b*[",
      "\\",
      "de",
      "%",
      "'; drop table x; --",
    ]) {
      expect(Array.isArray(await search(term))).toBe(true);
    }
    expect(await search("%")).toEqual([]);
    expect(await search("câmara", 1)).toHaveLength(1);
  });

  it("visitantes pesquisam mas não leem nem gravam sinónimos; só gestores gravam", async () => {
    await db.exec("SET ROLE anon");
    await expect(
      db.query("SELECT * FROM store_search_synonyms"),
    ).rejects.toThrow(/permission denied/);
    expect(await search("sirene")).toEqual([6]);
    await db.exec(
      `RESET ROLE; SET ROLE authenticated; SELECT set_config('test.uid', '${ws}', false);`,
    );
    await db.query(
      "INSERT INTO store_search_synonyms (workspace_id, term, equivalents) VALUES ($1, 'hdd', '{disco}')",
      [ws],
    );
    await expect(
      db.query(
        "INSERT INTO store_search_synonyms (workspace_id, term, equivalents) VALUES ($1, 'hdd', '{disco}')",
        [other],
      ),
    ).rejects.toThrow(/row-level security/);
    await db.exec("RESET ROLE");
  });
});
