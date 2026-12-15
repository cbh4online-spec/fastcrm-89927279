import { describe, it, expect, vi } from "vitest";

vi.setConfig({ testTimeout: 120_000 });
import { createFakeSupabase, makeCatalog, type FakeDb } from "./fakePostgrest";
import { fetchAllRows } from "@/lib/supabase/fetchAllRows";
import {
  fetchMatchingProductIds,
  fetchProductCatalogIndex,
  fetchProductPickerResults,
  fetchProductsByIds,
  fetchProductsPage,
  updateProductsByIds,
} from "@/lib/products/productListFetch";
import {
  computeIndicators,
  computedSmartPredicate,
  hasAnyImage,
  type ProductIndexRow,
  type ProductListFilters,
} from "@/lib/products/productListQuery";

const WS_A = "aaaa1111-0000-0000-0000-000000000000";
const WS_B = "bbbb2222-0000-0000-0000-000000000000";

function buildDb(n: number): FakeDb {
  const products = [...makeCatalog(WS_A, n), ...makeCatalog(WS_B, 300, 900_000)];
  // Produtos do outro workspace com nomes/SKUs iguais aos do workspace A.
  products.filter((p) => p.workspace_id === WS_B).forEach((p, i) => {
    p.name = `Produto ${String(n - 1 - i).padStart(6, "0")}`;
    p.sku = `SKU-${String(n - 1 - i).padStart(6, "0")}`;
  });
  const product_images = products
    .filter((_, i) => i % 11 === 0)
    .map((p) => ({ product_id: p.id, url: `https://cdn/${p.id}.jpg` }));
  const product_tags = products
    .filter((p, i) => i % 3 === 0)
    .map((p) => ({ product_id: p.id, workspace_id: p.workspace_id, tag: "promo" }));
  return { products, product_images, product_tags };
}

async function readAllPages(
  client: ReturnType<typeof createFakeSupabase>,
  filters: ProductListFilters,
  pageSize: number,
) {
  const ids: string[] = [];
  const rows: Array<Record<string, unknown>> = [];
  let total = -1;
  for (let page = 1; ; page++) {
    const res = await fetchProductsPage<Record<string, unknown>>(client, WS_A, filters, page, pageSize);
    if (total === -1) total = res.total;
    expect(res.total).toBe(total);
    rows.push(...res.rows);
    ids.push(...res.rows.map((r) => r.id as string));
    if (page * pageSize >= total) break;
  }
  return { ids, rows, total };
}

describe("limite de 1.000 linhas da API", () => {
  it("reproduz a causa: .limit(5000) devolve só 1.000 produtos", async () => {
    const client = createFakeSupabase(buildDb(1001));
    const { data } = await client.from("products").select("*").eq("workspace_id", WS_A).limit(5000);
    expect((data as unknown[]).length).toBe(1000);
  });

  it("fetchAllRows lê todas as linhas mesmo com max-rows inferior ao bloco pedido", async () => {
    const db = buildDb(2345);
    const client = createFakeSupabase(db, { maxRows: 400 });
    const { rows, total } = await fetchAllRows<{ id: string }>((withCount) =>
      client.from("products").select("id", withCount ? { count: "exact" } : undefined).eq("workspace_id", WS_A).order("id"),
    );
    expect(total).toBe(2345);
    expect(rows).toHaveLength(2345);
    expect(new Set(rows.map((r) => r.id)).size).toBe(2345);
  });
});

for (const n of [1001, 5000, 20000]) {
  describe(`catálogo com ${n} produtos`, () => {
    const db = buildDb(n);
    const client = createFakeSupabase(db);
    const all = db.products.filter((p) => p.workspace_id === WS_A);
    const allIds = new Set(all.map((p) => p.id));

    it("percorre todas as páginas: total exato, sem repetidos e só do workspace", async () => {
      const { ids, total, rows } = await readAllPages(client, { status: "all", sortBy: "updated_at", sortDirection: "desc" }, 250);
      expect(total).toBe(n);
      expect(ids).toHaveLength(n);
      expect(new Set(ids).size).toBe(n);
      expect(ids.every((id) => allIds.has(id))).toBe(true);
      expect(rows.every((r) => r.workspace_id === WS_A)).toBe(true);
      // O registo n.º 1.001 (e o último) está numa das páginas.
      expect(ids).toContain(all[1000].id);
      expect(ids).toContain(all[n - 1].id);
    });

    it("cada pedido de página usa .range() com contagem exata e nunca pede mais do que a página", async () => {
      client.requests.length = 0;
      await fetchProductsPage(client, WS_A, { status: "all" }, 3, 50);
      const pageReq = client.requests.find((r) => r.table === "products" && r.range);
      expect(pageReq?.range).toEqual([100, 149]);
      expect(pageReq?.count).toBe(true);
    });

    it("ordenação por preço com empates: páginas sem repetidos e ordem respeitada", async () => {
      const { ids, rows } = await readAllPages(client, { status: "all", sortBy: "base_price", sortDirection: "asc" }, 250);
      expect(new Set(ids).size).toBe(n);
      const prices = rows.map((r) => r.base_price as number);
      for (let i = 1; i < prices.length; i++) expect(prices[i]).toBeGreaterThanOrEqual(prices[i - 1]);
    });

    it("filtros aplicados antes da paginação (estado ativo)", async () => {
      const expected = all.filter((p) => p.status === "active").length;
      const { ids, total } = await readAllPages(client, { status: "active", sortBy: "name", sortDirection: "asc" }, 250);
      expect(total).toBe(expected);
      expect(new Set(ids).size).toBe(expected);
    });

    it("pesquisa por nome, SKU, código de barras e categoria em todo o catálogo", async () => {
      const last = all[n - 1];
      const byName = await fetchProductsPage<{ id: string }>(client, WS_A, { status: "all", search: last.name }, 1, 25);
      expect(byName.rows.map((r) => r.id)).toEqual([last.id]);
      const bySku = await fetchProductsPage<{ id: string }>(client, WS_A, { status: "all", search: last.sku! }, 1, 25);
      expect(bySku.rows.map((r) => r.id)).toEqual([last.id]);
      const byBarcode = await fetchProductsPage<{ id: string }>(client, WS_A, { status: "all", search: last.barcode! }, 1, 25);
      expect(byBarcode.rows.map((r) => r.id)).toEqual([last.id]);
      const byCategory = await fetchProductsPage(client, WS_A, { status: "all", search: "camaras" }, 1, 25);
      expect(byCategory.total).toBe(all.filter((p) => p.category === "Câmaras").length);
    });

    it("pesquisa sem search_norm (filtro antigo) também encontra pelo código de barras", async () => {
      const legacy = createFakeSupabase(db, { searchNorm: false });
      const last = all[n - 1];
      const res = await fetchProductsPage<{ id: string }>(legacy, WS_A, { status: "all", search: last.barcode! }, 1, 25);
      expect(res.rows.map((r) => r.id)).toEqual([last.id]);
    });

    it("filtro inteligente do servidor (sem preço) e seleção de todos os resultados", async () => {
      const expected = all.filter((p) => !p.base_price);
      const filters: ProductListFilters = { status: "all", activeFilterId: "smart_no_price" };
      const page = await fetchProductsPage(client, WS_A, filters, 1, 25);
      expect(page.total).toBe(expected.length);
      const ids = await fetchMatchingProductIds(client, WS_A, filters);
      expect(ids).toHaveLength(expected.length);
      expect(new Set(ids)).toEqual(new Set(expected.map((p) => p.id)));
    });

    it("filtro sem imagem considera a coluna images e a tabela product_images", async () => {
      const withJoin = new Set(db.product_images.map((i) => i.product_id));
      const expected = all.filter((p) => !(p.images && p.images.length) && !withJoin.has(p.id));
      const ids = await fetchMatchingProductIds(client, WS_A, { status: "all", activeFilterId: "smart_no_image" });
      expect(new Set(ids)).toEqual(new Set(expected.map((p) => p.id)));
    });

    it("filtro calculado (margem negativa) abrange todo o catálogo", async () => {
      const index = (await fetchProductCatalogIndex(client, WS_A, { status: "all" })).rows;
      expect(index).toHaveLength(n);
      const pred = computedSmartPredicate("smart_negative_margin", { canViewCostMargin: true })!;
      const expected = index.filter(pred).map((p) => p.id);
      const filters: ProductListFilters = { status: "all", activeFilterId: "smart_negative_margin", sortBy: "name", sortDirection: "asc" };
      const ids = await fetchMatchingProductIds(client, WS_A, filters, { index });
      expect(new Set(ids)).toEqual(new Set(expected));
      const page = await fetchProductsPage<{ id: string }>(client, WS_A, filters, 2, 10, { index });
      expect(page.total).toBe(expected.length);
      expect(page.rows.map((r) => r.id)).toEqual(ids.slice(10, 20));
    });

    it("etiqueta: filtra no servidor, só no workspace, e a seleção abrange todos", async () => {
      const tagged = new Set(db.product_tags.filter((t) => t.workspace_id === WS_A).map((t) => t.product_id));
      const filters: ProductListFilters = { status: "all", activeFilterId: "tag_promo" };
      const { ids, total } = await readAllPages(client, filters, 250);
      expect(total).toBe(tagged.size);
      expect(new Set(ids)).toEqual(tagged);
      const selected = await fetchMatchingProductIds(client, WS_A, filters);
      expect(new Set(selected)).toEqual(tagged);
    });

    it("indicadores calculados sobre o catálogo inteiro", async () => {
      const index = (await fetchProductCatalogIndex(client, WS_A, { status: "all" })).rows;
      const ind = computeIndicators(index, { canViewCostMargin: true });
      expect(ind.total).toBe(n);
      expect(ind.noImage).toBe(index.filter((p: ProductIndexRow) => !hasAnyImage(p)).length);
    });
  });
}

describe("isolamento e operações por id", () => {
  const db = buildDb(1500);
  const client = createFakeSupabase(db);

  it("ler por id ignora ids de outro workspace e mantém a ordem pedida", async () => {
    const a = db.products.filter((p) => p.workspace_id === WS_A);
    const b = db.products.find((p) => p.workspace_id === WS_B)!;
    const wanted = [a[1400].id, b.id, a[3].id, a[1400].id];
    const rows = await fetchProductsByIds<{ id: string }>(client, WS_A, wanted, "id");
    expect(rows.map((r) => r.id)).toEqual([a[1400].id, a[3].id]);
  });

  it("atualização em massa em blocos não toca noutro workspace", async () => {
    const a = db.products.filter((p) => p.workspace_id === WS_A).map((p) => p.id);
    const b = db.products.filter((p) => p.workspace_id === WS_B).map((p) => p.id);
    client.requests.length = 0;
    const n = await updateProductsByIds(client, WS_A, [...a, ...b], { store_published: true }, 200);
    expect(n).toBe(a.length + b.length);
    expect(client.requests.every((r) => (r.inSize ?? 0) <= 200)).toBe(true);
    expect(db.products.filter((p) => p.workspace_id === WS_A).every((p) => p.store_published)).toBe(true);
    expect(db.products.filter((p) => p.workspace_id === WS_B).some((p) => !p.store_published)).toBe(true);
  });

  it("página para lá do fim devolve lista vazia com o total real", async () => {
    const res = await fetchProductsPage(client, WS_A, { status: "all" }, 999, 25);
    expect(res.rows).toEqual([]);
    expect(res.total).toBe(1500);
  });
});

describe("seletores (faturas, propostas, loja) encontram produtos para lá do registo 1.000", () => {
  for (const n of [1001, 5000, 20000]) {
    it(`catálogo com ${n}: pesquisa por SKU, código de barras e nome no servidor`, async () => {
      const db = buildDb(n);
      const client = createFakeSupabase(db);
      const all = db.products.filter((p) => p.workspace_id === WS_A && p.status === "active");
      const target = all[all.length - 1]; // muito para lá do registo 1.000

      const bySku = await fetchProductPickerResults(client, WS_A, { search: target.sku!, limit: 50 });
      expect(bySku.rows[0].id).toBe(target.id);
      const byBarcode = await fetchProductPickerResults(client, WS_A, { search: target.barcode!, limit: 50 });
      expect(byBarcode.rows[0].id).toBe(target.id);
      const byName = await fetchProductPickerResults(client, WS_A, { search: target.name, limit: 50 });
      expect(byName.rows.map((r) => r.id)).toContain(target.id);

      // Sem pesquisa: mostra só os primeiros, mas o total é o real (todo o catálogo ativo).
      const none = await fetchProductPickerResults(client, WS_A, { limit: 50 });
      expect(none.rows).toHaveLength(50);
      expect(none.total).toBe(all.length);
      // Isolamento: o produto do outro workspace com o mesmo SKU nunca aparece.
      expect([...bySku.rows, ...byName.rows, ...none.rows].every((r) => (r as { workspace_id?: string }).workspace_id === WS_A)).toBe(true);
      expect(new Set(bySku.rows.map((r) => r.id)).size).toBe(bySku.rows.length);
    });
  }

  it("categoria e tipo filtram no servidor", async () => {
    const db = buildDb(3000);
    const client = createFakeSupabase(db);
    const expected = db.products.filter((p) => p.workspace_id === WS_A && p.status === "active" && p.category === "Alarmes");
    const res = await fetchProductPickerResults(client, WS_A, { category: "Alarmes", limit: 100 });
    expect(res.total).toBe(expected.length);
    expect(res.rows.every((r) => (r as { category?: string }).category === "Alarmes")).toBe(true);
  });
});
