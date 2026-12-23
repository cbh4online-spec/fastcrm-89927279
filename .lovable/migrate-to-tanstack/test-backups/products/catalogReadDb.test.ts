// Runs only in an isolated database; never writes production products.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, it, expect } from 'vitest';
const ws = '00000000-0000-0000-0000-000000000001';
const other = '00000000-0000-0000-0000-000000000002';
let db: PGlite;
async function catalog(filters = {}, mode = 'page', offset = 0, limit = 25, workspace = ws) {
  const result = await db.query<{ data: any }>('SELECT public.product_catalog_read($1,$2::jsonb,$3,$4,$5) AS data', [workspace, JSON.stringify(filters), mode, offset, limit]);
  return result.rows[0].data;
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-0000-0000-000000000099'::uuid $$;
    CREATE FUNCTION public.get_user_workspace_ids() RETURNS SETOF uuid LANGUAGE sql AS $$ SELECT '${ws}'::uuid $$;
    CREATE FUNCTION public.is_super_admin(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
    CREATE FUNCTION public.unaccent(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT translate($1,'âáãéêíóôõúç','aaaeeiooouc') $$;
    CREATE TABLE products(id uuid PRIMARY KEY, workspace_id uuid, status text, name text, sku text, category text, product_type text, billing_type text, base_price numeric, direct_cost numeric, tax_included boolean, tax_rate_estimate_pct numeric, images text[], updated_at timestamptz, total_units numeric, store_published boolean, ai_commerce_gate_blocked boolean, short_description text, commercial_description text);
    CREATE TABLE product_images(product_id uuid, workspace_id uuid, url text);
    CREATE TABLE product_market_research(product_id uuid, workspace_id uuid, research_date timestamptz);
    CREATE TABLE product_tags(product_id uuid, workspace_id uuid, tag text);
    CREATE TABLE workspaces(id uuid PRIMARY KEY, managed_by_workspace_id uuid);
    CREATE TABLE workspace_members(workspace_id uuid, user_id uuid, role text);
    INSERT INTO products SELECT ('10000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid, '${ws}', 'active', 'Câmera Ajax '||n, 'SKU-'||n, CASE WHEN n=1001 THEN 'Última categoria' ELSE 'Câmeras' END, 'simple', 'one_time', 19.9, 5, true, 23, '{}', now()-n*interval '1 minute', 1, true, false, '', '' FROM generate_series(1,1001) n;
    INSERT INTO products VALUES ('20000000-0000-0000-0000-000000000001','${other}','active','PRIVATE','PRIVATE',NULL,'simple','one_time',1,1,false,0,'{}',now(),1,false,false,'','');
    INSERT INTO product_images VALUES ('10000000-0000-0000-0000-000000000001','${ws}','one.jpg');
    INSERT INTO product_tags VALUES ('10000000-0000-0000-0000-000000001001','${ws}','fim');`);
  await db.exec(readFileSync('drizzle/migrations/0255_product_catalog_read.sql','utf8'));
  await db.exec(readFileSync('drizzle/migrations/0256_product_catalog_validation.sql','utf8'));
  await db.exec(`GRANT USAGE ON SCHEMA public,auth TO authenticated;
    GRANT SELECT ON products,product_images,product_market_research,product_tags TO authenticated;
    ALTER TABLE products ENABLE ROW LEVEL SECURITY;
    CREATE POLICY visible_products ON products FOR SELECT TO authenticated USING (workspace_id='${ws}' OR store_published);
    ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Product images can be viewed by workspace managers" ON product_images FOR SELECT TO authenticated USING (workspace_id='${ws}');
    CREATE POLICY "Super admins can view all products" ON products FOR SELECT TO authenticated USING (public.is_super_admin(auth.uid()));
    ALTER TABLE product_market_research ENABLE ROW LEVEL SECURITY;
    CREATE POLICY visible_research ON product_market_research FOR SELECT TO authenticated USING (workspace_id='${ws}');
    ALTER TABLE product_tags ENABLE ROW LEVEL SECURITY;
    CREATE POLICY visible_tags ON product_tags FOR SELECT TO authenticated USING (workspace_id='${ws}');
    GRANT SELECT ON workspaces,workspace_members TO authenticated;`);
  await db.exec(readFileSync('drizzle/migrations/0261_product_catalog_scalar_reads.sql','utf8'));
  await db.exec(readFileSync('drizzle/migrations/0262_product_catalog_indexed_page.sql','utf8'));
  await db.exec('SET ROLE authenticated;');
}, 30000);
afterAll(async () => { await db.close(); });
it('returns 25 items and the exact full total', async () => {
  const page = await catalog({ status: 'active' });
  expect(page.total).toBe(1001); expect(page.items).toHaveLength(25);
  expect(page.items[0].product_images).toEqual([{url:'one.jpg'}]);
});
it('search and tag filter find records beyond the first 1000', async () => {
  const search = await catalog({searchWords:['camera','1001']});
  expect(search.total).toBe(1); expect(search.items[0].sku).toBe('SKU-1001');
  const tagged = await catalog({tag:'fim'}); expect(tagged.total).toBe(1);
});
it('smart image filter uses the relational fallback over the complete catalogue', async () => {
  const page = await catalog({smart:'smart_no_image'});
  expect(page.total).toBe(1000); expect(page.items.every((p:any)=>p.sku!=='SKU-1')).toBe(true);
});
it('last page and ids mode have stable, non-repeating destinations', async () => {
  const last = await catalog({},'page',1000);
  expect(last.items).toHaveLength(1); expect(last.items[0].sku).toBe('SKU-1001');
  const ids = await catalog({},'ids'); expect(Object.keys(ids.items[0])).toEqual(['id']);
});
it('totals and categories do not stop at the API cap', async () => {
  const summary = await catalog({},'summary');
  expect(summary.stats.total).toBe(1001); expect(summary.indicators.noImage).toBe(1000);
  expect(summary.stats.totalValue).toBeCloseTo(1001*19.9);
  const facets = await catalog({},'facets'); expect(facets.categories).toContain('Última categoria');
});
it('does not allow another workspace even if its products are public', async () => {
  await expect(catalog({},'page',0,25,other)).rejects.toThrow('Sem acesso');
});
it('rejects invalid limits instead of returning an unbounded catalogue', async () => {
  await expect(catalog({},'page',0,501)).rejects.toThrow('inválido');
});

it('rejects null limits and malformed searches', async () => {
  await expect(db.query('SELECT public.product_catalog_read($1,$2,$3,$4,$5)', [ws, '{}', 'page', 0, null])).rejects.toThrow('inválido');
  await expect(catalog({searchWords: 'not an array'})).rejects.toThrow('inválida');
});
