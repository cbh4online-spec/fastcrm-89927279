import { describe, it, expect } from "vitest";
import { resolveStoreProducts } from "../../../supabase/functions/_shared/store-pricing";

const product = (over: Record<string, unknown> = {}) => ({
  id: "p1",
  name: "Cama Alba",
  base_price: 359.99,
  tax_included: true,
  currency: "EUR",
  sku: "CE-ALBA-01",
  track_stock: false,
  stock_status: "in_stock",
  category_id: null,
  metadata: {
    store_options: { version: 1, groups: [{ kind: "size", required: true, values: ["140x190", "160x200"] }] },
  },
  ...over,
});

function fakeSupabase(rows: unknown[], productPageConfig: unknown = null) {
  const chain: any = {
    select: () => chain,
    eq: () => chain,
    in: () => Promise.resolve({ data: rows, error: null }),
    maybeSingle: () => Promise.resolve({ data: productPageConfig ? { product_page_config: productPageConfig } : null, error: null }),
  };
  return { from: () => chain };
}

describe("checkout no servidor: escolhas do produto", () => {
  it("recusa a linha sem a escolha obrigatória", async () => {
    await expect(
      resolveStoreProducts(fakeSupabase([product()]), "ws", [{ productId: "p1", quantity: 1 }]),
    ).rejects.toThrow('Escolha Tamanho para "Cama Alba".');
  });

  it("recusa valores que o produto não oferece", async () => {
    await expect(
      resolveStoreProducts(fakeSupabase([product()]), "ws", [
        { productId: "p1", quantity: 1, options: [{ kind: "size", value: "200x200" }] },
      ]),
    ).rejects.toThrow(/já não está disponível/);
  });

  it("guarda a escolha validada na linha da encomenda (store_orders.items)", async () => {
    const { normalized } = await resolveStoreProducts(fakeSupabase([product()]), "ws", [
      { productId: "p1", quantity: 1, options: [{ kind: "size", value: "160x200" }] },
      { productId: "p1", quantity: 2, options: [{ kind: "size", value: "140x190" }] },
    ]);
    expect(normalized).toHaveLength(2);
    expect(normalized[0].options).toEqual([{ kind: "size", label: "Tamanho", value: "160x200", group: "size" }]);
    expect(normalized[1].options?.[0].value).toBe("140x190");
    expect(normalized[0].unit_price).toBe(359.99); // as opções não mudam o preço
  });

  it("produtos sem opções continuam iguais (sem campo options)", async () => {
    const { normalized } = await resolveStoreProducts(fakeSupabase([product({ metadata: null })]), "ws", [
      { productId: "p1", quantity: 1 },
    ]);
    expect(normalized[0]).not.toHaveProperty("options");
  });
});

describe("checkout no servidor: disponibilidade por produto", () => {
  const plain = (over: Record<string, unknown> = {}) => product({ metadata: {}, ...over });

  it("marca a linha «Por encomenda» com o prazo e aceita stock zero", async () => {
    const { normalized } = await resolveStoreProducts(
      fakeSupabase([
        plain({
          track_stock: true,
          stock_quantity: 0,
          metadata: { store_availability: { mode: "made_to_order", lead_time: "1 mês" } },
        }),
      ]),
      "ws",
      [{ productId: "p1", quantity: 2 }],
    );
    expect(normalized[0]).toMatchObject({ fulfilment: "made_to_order", lead_time: "1 mês", quantity: 2 });
  });

  it("produto em stock não leva marca de encomenda", async () => {
    const { normalized } = await resolveStoreProducts(
      fakeSupabase([plain({ track_stock: true, stock_quantity: 4, metadata: { store_availability: { mode: "in_stock" } } })]),
      "ws",
      [{ productId: "p1", quantity: 1 }],
    );
    expect(normalized[0].fulfilment).toBeUndefined();
  });

  it("recusa «Em stock» com quantidade zero", async () => {
    await expect(
      resolveStoreProducts(
        fakeSupabase([plain({ track_stock: true, stock_quantity: 0, metadata: { store_availability: { mode: "in_stock" } } })]),
        "ws",
        [{ productId: "p1", quantity: 1 }],
      ),
    ).rejects.toThrow('"Cama Alba" está esgotado');
  });

  it("recusa produto indisponível", async () => {
    await expect(
      resolveStoreProducts(
        fakeSupabase([plain({ track_stock: true, stock_quantity: 10, metadata: { store_availability: { mode: "unavailable" } } })]),
        "ws",
        [{ productId: "p1", quantity: 1 }],
      ),
    ).rejects.toThrow('"Cama Alba" está indisponível');
  });
});
