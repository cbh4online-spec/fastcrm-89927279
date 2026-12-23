/**
 * Validação local (Postgres 16) da recuperação de imagens de fornecedores, com dados sintéticos.
 * Não toca em nenhuma base remota: exige DATABASE_URL de uma base local descartável.
 *
 *   createdb sir_validate
 *   DATABASE_URL=postgres://postgres@localhost:5433/sir_validate npx tsx scripts/supplier-image-recovery/validate.ts
 *
 * Gera um catálogo ao estilo Visiotech (~50 MB, `name` com o código, `image_path`, `extra_images_paths`
 * em JSON com `details` e miniaturas `_thumb`), lê-o com o mesmo leitor incremental da edge function,
 * carrega-o pelas RPCs, simula, grava em lotes concorrentes com interrupção e falhas forçadas, e
 * verifica as garantias (só imagens em falta, capa, galeria sem _thumb nem duplicados, preços e stock
 * intactos, isolamento por workspace, permissões).
 */
import postgres from "postgres";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  createCatalogueReader, normalizeImageMapping, type SnapshotRowPayload,
} from "../../supabase/functions/_shared/supplierImageRecovery.ts";

const url = process.env.DATABASE_URL;
if (!url || !/localhost|127\.0\.0\.1|\/tmp/.test(url)) throw new Error("Defina DATABASE_URL de uma base LOCAL descartável.");
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const PRODUCTS = Number(process.env.PRODUCTS ?? 10_500);
const CATALOGUE = Number(process.env.CATALOGUE ?? 12_000);
const sql = postgres(url, { max: 8, onnotice: () => {} });

const results: string[] = [];
const ok = (cond: unknown, label: string) => {
  if (!cond) throw new Error("FALHOU: " + label);
  results.push("✓ " + label);
};
const timed = async <T>(label: string, fn: () => Promise<T>): Promise<T> => {
  const t = performance.now();
  const value = await fn();
  results.push(`⏱ ${label}: ${((performance.now() - t) / 1000).toFixed(2)} s`);
  return value;
};

type Claims = { sub: string; role: string };
async function as<T>(claims: Claims, fn: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
  return sql.begin(async tx => {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify(claims)}, true)`;
    await tx.unsafe(claims.role === "service_role" ? "set local role service_role" : "set local role authenticated");
    return fn(tx);
  }) as Promise<T>;
}

const CDN = "https://cdn.example-supplier.test/images/productos/products/";
const ref = (i: number) => `VT-${String(i).padStart(5, "0")}-AJ`;
const cover = (i: number) => `${CDN}${ref(i)}/${ref(i)}.png`;
const detail = (i: number, n: number) => `${CDN}${ref(i)}/detalle${n}.png`;

function catalogueCsv(): string {
  const header = ["id", "name", "description", "price", "stock", "image_path", "extra_images_paths"];
  const quote = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [header.join(",")];
  const filler = "<p>Detector sem fios, \"grau 2\", alcance 12 m;\nbateria 5 anos.</p>".repeat(48);
  for (let i = 0; i < CATALOGUE; i++) {
    const details = [detail(i, 1), detail(i, 1).replace(".png", "_thumb.png"), detail(i, 2),
      detail(i, 2).replace(".png", "_thumb.png"), cover(i)];
    // Linhas 11 000–11 249 repetem referências 10 000–10 249: 200 com imagens diferentes (ambíguas), 50 iguais.
    const repeated = i >= 11_000 && i < 11_250;
    const sameImages = i >= 11_200 && i < 11_250;
    const name = repeated ? ref(i - 1000) : ref(i);
    const c = sameImages ? cover(i - 1000) : cover(i);
    const d = sameImages ? [detail(i - 1000, 1), detail(i - 1000, 2)] : details;
    lines.push([String(i), quote(name), quote(filler), quote("12,50"), "High", quote(c), quote(JSON.stringify({ details: d }))].join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

async function main() {
  await sql.unsafe(readFileSync(join(here, "stubs.sql"), "utf8"));
  await sql.unsafe(readFileSync(join(root, "supabase/migrations/20260320191212_7ed47b1b-1c6d-42a4-9cec-8c1b0a01a6b8.sql"), "utf8"));
  await sql.unsafe(readFileSync(join(root, "drizzle/migrations/0024_sync_product_images_array.sql"), "utf8"));
  await sql.unsafe(readFileSync(join(root, "drizzle/migrations/0257_supplier_image_recovery.sql"), "utf8"));

  const [wsA] = await sql`insert into workspaces(name) values ('A') returning id`;
  const [wsB] = await sql`insert into workspaces(name) values ('B') returning id`;
  const manager = { sub: crypto.randomUUID(), role: "authenticated" };
  const member = { sub: crypto.randomUUID(), role: "authenticated" };
  const otherManager = { sub: crypto.randomUUID(), role: "authenticated" };
  await sql`insert into workspace_members values (${wsA.id}, ${manager.sub}, 'admin'), (${wsA.id}, ${member.sub}, 'member'),
            (${wsB.id}, ${otherManager.sub}, 'owner')`;
  const [supplier] = await sql`insert into suppliers(workspace_id) values (${wsA.id}) returning id`;
  const [feed] = await sql`insert into supplier_feeds(workspace_id, supplier_id, feed_name, feed_url, csv_delimiter)
                           values (${wsA.id}, ${supplier.id}, 'Visiotech', 'https://example.test/feed.csv', ',') returning id`;

  // Produtos do workspace A (PRODUCTS no total).
  const groups = {
    exact: 6000, compact: 1500, supplierSku: 500, mpn: 300, ambiguous: 200, sameImages: 50, noMatch: 950, manual: 1000,
  };
  const extra = PRODUCTS - Object.values(groups).reduce((a, b) => a + b, 0);
  const rows: Record<string, unknown>[] = [];
  const supplierLinks: { idx: number; sku: string }[] = [];
  let i = 0;
  const push = (sku: string | null, mpn: string | null, images: string[] = []) =>
    rows.push({ workspace_id: wsA.id, name: "Produto " + rows.length, sku, mpn, images,
      base_price: 10 + (rows.length % 90), direct_cost: 5, stock_quantity: rows.length % 7,
      short_description: "Descrição manual " + rows.length });
  for (let k = 0; k < groups.exact; k++) push(ref(i++), null);
  for (let k = 0; k < groups.compact; k++) push(ref(i++).replace(/-/g, " ").toLowerCase(), null);
  for (let k = 0; k < groups.supplierSku; k++) { supplierLinks.push({ idx: rows.length, sku: ref(i++) }); push("INT-" + k, null); }
  for (let k = 0; k < groups.mpn; k++) push("LOJA-" + k, ref(i++));
  for (let k = 0; k < groups.ambiguous; k++) push(ref(10_000 + k), null); // repetidas nas linhas 11 000–11 199
  for (let k = 0; k < groups.sameImages; k++) push(ref(10_000 + 200 + k), null); // 11 200–11 249: mesmas imagens
  for (let k = 0; k < groups.noMatch; k++) push("SEM-FORNECEDOR-" + k, null);
  for (let k = 0; k < groups.manual; k++) push(ref(i++), null, ["https://loja.test/manual-" + k + ".jpg"]);
  for (let k = 0; k < extra; k++) push(ref(i++), null);
  const expectedMatched = groups.exact + groups.compact + groups.supplierSku + groups.mpn + groups.sameImages + extra;

  await timed(`inserir ${rows.length} produtos (A) + ${groups.exact} (B)`, async () => {
    for (let s = 0; s < rows.length; s += 2000) await sql`insert into products ${sql(rows.slice(s, s + 2000))}`;
    await sql`insert into products (workspace_id, name, sku, base_price, stock_quantity)
              select ${wsB.id}, 'B ' || g, 'VT-' || lpad(g::text, 5, '0') || '-AJ', 99, 3 from generate_series(0, ${groups.exact - 1}) g`;
    // Fotografias manuais já existentes (na galeria e na lista antiga).
    await sql`insert into product_images (workspace_id, product_id, url, position, is_cover)
              select workspace_id, id, images[1], 0, true from products where workspace_id = ${wsA.id} and cardinality(images) > 0`;
    const ids = await sql`select id, name from products where workspace_id = ${wsA.id}`;
    const byName = new Map(ids.map(r => [r.name as string, r.id as string]));
    const links = supplierLinks.map(l => ({ workspace_id: wsA.id, supplier_id: supplier.id,
      product_id: byName.get("Produto " + l.idx), supplier_sku: l.sku }));
    await sql`insert into supplier_products ${sql(links)}`;
  });
  const before = await sql`select md5(string_agg(concat_ws('|', id, base_price, direct_cost, stock_quantity, short_description, name, sku), ',' order by id)) h
                           from products`;
  const manualBefore = await sql`select md5(string_agg(concat_ws('|', product_id, url, position, is_cover), ',' order by product_id, url)) h
                                 from product_images`;

  // 1. Ler o catálogo uma vez (como a edge function, aos pedaços de 64 KB).
  const csv = catalogueCsv();
  const mapping = normalizeImageMapping({ cover_column: "image_path", gallery_column: "extra_images_paths", reference_columns: ["name"] });
  const batches: SnapshotRowPayload[][] = [];
  const heapBefore = process.memoryUsage().heapUsed;
  const reader = createCatalogueReader({ mapping, onBatch: b => batches.push(b) });
  const stats = await timed(`ler catálogo de ${(csv.length / 1e6).toFixed(1)} MB (${CATALOGUE} linhas)`, async () => {
    for (let s = 0; s < csv.length; s += 65536) reader.push(csv.slice(s, s + 65536));
    return reader.end();
  });
  results.push(`ℹ memória extra do leitor (inclui as linhas extraídas): ${((process.memoryUsage().heapUsed - heapBefore) / 1e6).toFixed(0)} MB`);
  ok(stats.rows === CATALOGUE && stats.with_images === CATALOGUE, `catálogo lido: ${stats.rows} linhas com imagens`);
  const sample = batches[0][3];
  ok(sample.cover === cover(3) && sample.gallery.length === 2 && !sample.gallery.some(u => u.includes("_thumb")),
    "linha do catálogo: capa = image_path, galeria = 2 detalhes, sem _thumb nem a capa repetida");

  // Permissões: membro sem gestão e gestor de outro workspace são recusados.
  for (const [who, label] of [[member, "membro sem gestão"], [otherManager, "gestor de outro workspace"]] as const) {
    const refused = await as(who, tx => tx`select supplier_image_snapshot_begin(${feed.id}, ${sql.json(mapping)}, 'feed')`)
      .then(() => false, e => /permissão|não encontrado/i.test(String(e.message)));
    ok(refused, `carregar catálogo recusado a ${label}`);
  }

  const begin = await as(manager, tx => tx`select supplier_image_snapshot_begin(${feed.id}, ${sql.json(mapping)}, 'feed') r`);
  const snapshotId = begin[0].r.snapshot_id as string;
  await timed("carregar catálogo na base (RPC add_rows, lotes de 1000)", async () => {
    for (const batch of batches) await as({ sub: "", role: "service_role" }, tx => tx`select supplier_image_snapshot_add_rows(${snapshotId}, ${sql.json(batch)})`);
  });
  const fin = await as(manager, tx => tx`select supplier_image_snapshot_finish(${snapshotId}, true, ${sql.json(stats)}) r`);
  ok(fin[0].r.status === "ready" && fin[0].r.row_count === CATALOGUE, "catálogo pronto");
  const again = await as(manager, tx => tx`select supplier_image_snapshot_begin(${feed.id}, ${sql.json(mapping)}, 'feed') r`);
  ok(again[0].r.reused === true && again[0].r.snapshot_id === snapshotId, "nova simulação reutiliza o catálogo (não volta a descarregar)");

  // 2. Simulação.
  const sim = await timed("simulação", () =>
    as(manager, tx => tx`select supplier_image_recovery_simulate(${snapshotId}, 'missing') r`));
  const s = sim[0].r;
  results.push("ℹ simulação: " + JSON.stringify(s));
  ok(s.eligible === PRODUCTS - groups.manual, `elegíveis = só produtos sem imagens (${s.eligible})`);
  ok(s.matched === expectedMatched, `com correspondência = ${s.matched} (esperado ${expectedMatched})`);
  ok(s.ambiguous === groups.ambiguous, `ambíguos não são gravados (${s.ambiguous})`);
  ok(s.no_match === groups.noMatch, `sem correspondência registados (${s.no_match})`);
  ok(s.by_field["sku:compact"] === groups.compact && s.by_field["supplier_sku:exact"] === groups.supplierSku
    && s.by_field["mpn:exact"] === groups.mpn, "correspondência por SKU, SKU sem separadores, referência do fornecedor e MPN");
  ok(s.planned_gallery === s.matched * 2, "galeria planeada: 2 imagens por produto (sem _thumb nem duplicados)");
  const untouched = await sql`select count(*)::int n from product_images`;
  ok(untouched[0].n === groups.manual, "a simulação não grava imagens");
  const jobId = s.job_id as string;
  ok((await as(otherManager, tx => tx`select count(*)::int n from supplier_image_recovery_items where job_id = ${jobId}`))[0].n === 0,
    "outro workspace não vê o registo (RLS)");

  // 3. Falhas forçadas e interrupção.
  await sql`create function fail_some() returns trigger language plpgsql as $$
            begin if new.url like '%VT-004%' then raise exception 'falha simulada de escrita'; end if; return new; end $$`;
  await sql`create trigger fail_some before insert on product_images for each row execute function fail_some()`;
  await as(manager, async tx => {
    await tx`select supplier_image_recovery_run_batch(${jobId}, 300)`;
    throw new Error("interrupção");
  }).catch(() => {});
  ok((await sql`select count(*)::int n from supplier_image_recovery_items where job_id=${jobId} and status='pending'`)[0].n === expectedMatched,
    "interrupção a meio de um lote: nada fica a meio, tudo continua por gravar");

  const runAll = async (concurrency: number, batch: number) => {
    let calls = 0;
    const worker = async () => {
      for (;;) {
        const r = await as(manager, tx => tx`select supplier_image_recovery_run_batch(${jobId}, ${batch}) r`);
        calls++;
        if (r[0].r.remaining === 0 || (r[0].r.done + r[0].r.failed + r[0].r.skipped) === 0) return;
      }
    };
    await Promise.all(Array.from({ length: concurrency }, worker));
    return calls;
  };
  const calls = await timed(`gravar ${expectedMatched} produtos (4 em paralelo, lotes de 200)`, () => runAll(4, 200));
  results.push(`ℹ chamadas run_batch: ${calls}`);
  let sum = (await as(manager, tx => tx`select supplier_image_recovery_summary(${jobId}) r`))[0].r;
  ok(sum.failed === 100 && sum.pending === 0, `falhas registadas sem parar o resto (${sum.failed})`);
  ok(sum.done + sum.failed === expectedMatched, "todos os produtos com correspondência foram tratados uma vez");

  await sql`drop trigger fail_some on product_images`;
  const requeued = (await as(manager, tx => tx`select supplier_image_recovery_retry_failed(${jobId}) r`))[0].r;
  await runAll(2, 200);
  sum = (await as(manager, tx => tx`select supplier_image_recovery_summary(${jobId}) r`))[0].r;
  ok(requeued === 100 && sum.failed === 0 && sum.done === expectedMatched && sum.status === "completed",
    "retomar as falhas conclui a execução");

  // 4. Verificações finais.
  const check = await sql`
    select count(*) filter (where n_cover <> 1)::int bad_cover,
           count(*) filter (where n <> 3)::int bad_count,
           count(*) filter (where thumbs > 0)::int thumbs,
           count(*) filter (where cardinality(p.images) <> 3 or p.images[1] <> cover)::int bad_sync
      from (select pi.product_id, count(*) n, count(*) filter (where is_cover) n_cover,
                   count(*) filter (where url like '%\\_thumb%') thumbs,
                   (array_agg(url) filter (where is_cover))[1] cover
              from product_images pi join supplier_image_recovery_items it on it.product_id = pi.product_id and it.job_id = ${jobId}
             group by pi.product_id) g join products p on p.id = g.product_id`;
  ok(check[0].bad_cover === 0 && check[0].bad_count === 0 && check[0].thumbs === 0,
    "cada produto ficou com 1 capa + 2 imagens de galeria, sem _thumb");
  ok(check[0].bad_sync === 0, "products.images sincronizado pelo trigger existente, capa em primeiro");
  const coverOk = await sql`select count(*)::int n from product_images pi join products p on p.id = pi.product_id
                            where pi.is_cover and p.workspace_id = ${wsA.id} and p.sku = ${ref(5)} and pi.url = ${cover(5)}`;
  ok(coverOk[0].n === 1, "a capa é o image_path do fornecedor");
  const after = await sql`select md5(string_agg(concat_ws('|', id, base_price, direct_cost, stock_quantity, short_description, name, sku), ',' order by id)) h from products`;
  ok(after[0].h === before[0].h, "preços, custos, stock, descrições, nomes e SKU intactos em todos os produtos");
  const manualAfter = await sql`select md5(string_agg(concat_ws('|', product_id, url, position, is_cover), ',' order by product_id, url)) h
                                from product_images pi where exists (select 1 from products p where p.id = pi.product_id and p.images[1] like 'https://loja.test/%')`;
  ok(manualAfter[0].h === manualBefore[0].h, "imagens manuais intactas (mesmas linhas, posições e capa)");
  const b = await sql`select count(*)::int n from product_images where workspace_id = ${wsB.id}`;
  ok(b[0].n === 0, "workspace B (mesmos SKU) não recebeu nenhuma imagem");

  const rerun = (await as(manager, tx => tx`select supplier_image_recovery_simulate(${snapshotId}, 'missing') r`))[0].r;
  ok(rerun.matched === 0, "nova simulação: já não há produtos com correspondência por preencher (idempotente)");
  await as(manager, tx => tx`select supplier_image_recovery_cancel(${rerun.job_id})`);

  // 5. Modo «completar galeria»: acrescenta sem mexer na capa manual; fotos só na lista antiga são preservadas.
  const [legacy] = await sql`insert into products (workspace_id, name, sku, images, primary_image_index, base_price)
                             values (${wsA.id}, 'Legado', ${ref(11_500)}, ${["https://loja.test/l0.jpg", "https://loja.test/l1.jpg"]}, 1, 50)
                             returning id`;
  const full = (await as(manager, tx => tx`select supplier_image_recovery_simulate(${snapshotId}, 'complete_gallery') r`))[0].r;
  const fullJob = full.job_id as string;
  for (;;) {
    const r = await as(manager, tx => tx`select supplier_image_recovery_run_batch(${fullJob}, 500) r`);
    if (r[0].r.remaining === 0) break;
  }
  const manualCheck = await sql`
    select count(*) filter (where c.url like 'https://loja.test/manual-%')::int manual_cover, count(*)::int n
      from product_images c join products p on p.id = c.product_id
     where c.is_cover and p.workspace_id = ${wsA.id} and p.images[1] like 'https://loja.test/manual-%'`;
  ok(manualCheck[0].n === groups.manual && manualCheck[0].manual_cover === groups.manual,
    "completar galeria: a capa manual mantém-se em todos os produtos");
  const added = await sql`select count(*)::int n from product_images pi join products p on p.id = pi.product_id
                          where p.images[1] like 'https://loja.test/manual-%' and not pi.is_cover`;
  ok(added[0].n === groups.manual * 3, "completar galeria: capa e detalhes do fornecedor acrescentados depois da manual");
  const leg = await sql`select url, is_cover, position from product_images where product_id = ${legacy.id} order by position`;
  ok(leg.length === 5 && leg[0].url === "https://loja.test/l1.jpg" && leg[0].is_cover && leg[1].url === "https://loja.test/l0.jpg",
    "completar galeria: fotos da lista antiga preservadas, com a capa escolhida em primeiro");

  console.log(results.join("\n"));
  await sql.end();
}

main().catch(async e => {
  console.log(results.join("\n"));
  console.error(e);
  await sql.end();
  process.exit(1);
});
