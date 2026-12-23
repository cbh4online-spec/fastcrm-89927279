import { describe, it, expect, vi } from "vitest";

vi.setConfig({ testTimeout: 120_000 });
import { createFakeSupabase, makeCatalog, type FakeDb } from "./fakePostgrest";
import { fetchAllRows } from "@/lib/supabase/fetchAllRows";
import { fetchAllProducts, fetchProductPickerResults } from "@/lib/products/productReads";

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
  return { products, product_images, product_tags: [] };
}

type Row = { id: string; workspace_id: string; base_price: number | null; images?: string[] | null; category?: string | null };

describe("limite de 1.000 linhas da API", () => {
  it("reproduz a causa: .limit(5000) devolve só 1.000 produtos", async () => {
    const client = createFakeSupabase(buildDb(1001));
    const { data } = await client.from("products").select("*").eq("workspace_id", WS_A).limit(5000);
    expect((data as unknown[]).length).toBe(1000);
  });

  it("fetchAllRows lê todas as linhas mesmo com max-rows inferior ao bloco pedido", async () => {
    const client = createFakeSupabase(buildDb(2345), { maxRows: 400 });
    const { rows, total } = await fetchAllRows<{ id: string }>((withCount) =>
      client.from("products").select("id", withCount ? { count: "exact" } : undefined).eq("workspace_id", WS_A).order("id"),
    );
    expect(total).toBe(2345);
    expect(rows).toHaveLength(2345);
    expect(new Set(rows.map((r) => r.id)).size).toBe(2345);
  });
});

for (const n of [1001, 5000, 20000]) {
  describe(`useProducts: catálogo com ${n} produtos`, () => {
    const db = buildDb(n);
    const client = createFakeSupabase(db);
    const all = db.products.filter((p) => p.workspace_id === WS_A);

    it("lê o catálogo inteiro em blocos de .range(): total exato, sem repetidos e só do workspace", async () => {
      client.requests.length = 0;
      const rows = await fetchAllProducts<Row>(client, WS_A, { status: "all" });
      expect(rows).toHaveLength(n);
      expect(new Set(rows.map((r) => r.id)).size).toBe(n);
      expect(rows.every((r) => r.workspace_id === WS_A)).toBe(true);
      expect(rows.map((r) => r.id)).toContain(all[1000].id);
      const reads = client.requests.filter((r) => r.table === "products" && r.range);
      expect(reads.every((r) => r.range![1] - r.range![0] + 1 <= 1000)).toBe(true);
      expect(reads[0].count).toBe(true);
    });

    it("ordenação por preço com empates: ordem respeitada e sem repetidos entre blocos", async () => {
      const rows = await fetchAllProducts<Row>(client, WS_A, { status: "all", sortBy: "base_price", sortDirection: "asc" });
      expect(new Set(rows.map((r) => r.id)).size).toBe(n);
      for (let i = 1; i < rows.length; i++) expect(rows[i].base_price!).toBeGreaterThanOrEqual(rows[i - 1].base_price!);
    });

    it("filtros aplicados no servidor (estado ativo)", async () => {
      const rows = await fetchAllProducts<Row>(client, WS_A, { status: "active" });
      expect(rows).toHaveLength(all.filter((p) => p.status === "active").length);
    });

    it("pesquisa por nome, SKU, código de barras e categoria em todo o catálogo", async () => {
      const last = all[n - 1];
      for (const term of [last.name, last.sku!, last.barcode!]) {
        const rows = await fetchAllProducts<Row>(client, WS_A, { status: "all", search: term });
        expect(rows.map((r) => r.id)).toEqual([last.id]);
      }
      const byCategory = await fetchAllProducts<Row>(client, WS_A, { status: "all", search: "camaras" });
      expect(byCategory).toHaveLength(all.filter((p) => p.category === "Câmaras").length);
    });

    it("pesquisa sem search_norm (filtro antigo) também encontra pelo código de barras", async () => {
      const legacy = createFakeSupabase(db, { searchNorm: false });
      const last = all[n - 1];
      const rows = await fetchAllProducts<Row>(legacy, WS_A, { status: "all", search: last.barcode! });
      expect(rows.map((r) => r.id)).toEqual([last.id]);
    });

    it("imagens da tabela product_images preenchem a coluna images vazia", async () => {
      const rows = await fetchAllProducts<Row>(client, WS_A, { status: "all" });
      const withJoin = new Set(db.product_images.map((i) => i.product_id));
      const sample = rows.find((r) => withJoin.has(r.id) && !all.find((p) => p.id === r.id)!.images!.length);
      expect(sample?.images?.length).toBeGreaterThan(0);
    });
  });
}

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
