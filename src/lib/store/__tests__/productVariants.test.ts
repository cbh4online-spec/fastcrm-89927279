import { describe, expect, it } from "vitest";
import { resolveStoreProducts } from "../../../../supabase/functions/_shared/store-pricing";
import {
  parseStoreOptions,
  validateStoreOptionSelection,
} from "@/lib/store/productOptions";
import {
  decrementVariantStock,
  selectedVariant,
  variantAxes,
  variantChoices,
  withVariantOptions,
  type StoreVariantRow,
} from "@/lib/store/productVariants";

const variant = (over: Partial<StoreVariantRow> = {}): StoreVariantRow => ({
  id: "v1",
  product_id: "p1",
  name: "Azul",
  sku: null,
  price_override: null,
  stock_quantity: 1,
  stock_reserved: 0,
  track_stock: true,
  attributes: {},
  ...over,
});

const product = (over: Record<string, unknown> = {}) => ({
  id: "p1",
  name: "Cama Teste",
  base_price: 300,
  tax_included: true,
  currency: "EUR",
  sku: "CAMA",
  track_stock: false,
  stock_status: "available",
  metadata: {} as unknown,
  ...over,
});

/** Tabelas simples: cada leitura devolve as linhas da sua tabela. */
function fakeSupabase(
  products: unknown[],
  variants: unknown[],
  settings: unknown = null,
) {
  return {
    from: (table: string) => {
      const rows =
        table === "products"
          ? products
          : table === "product_variants"
            ? variants
            : [];
      const chain: any = {
        maybeSingle: () => Promise.resolve({ data: settings, error: null }),
        then: (ok: any, ko: any) =>
          Promise.resolve({ data: rows, error: null }).then(ok, ko),
      };
      for (const m of ["select", "eq", "in", "order"]) chain[m] = () => chain;
      return chain;
    },
  };
}

const pick = (value: string) => [{ group: "variant", kind: "other", value }];

describe("variantes da ficha nas escolhas da loja", () => {
  it("separa os atributos em escolhas pela ordem do nome", () => {
    const rows = [
      variant({
        id: "a",
        name: "Azul / 140",
        attributes: { Tamanho: "140", Cor: "Azul" },
      }),
      variant({
        id: "b",
        name: "Cinza / 140",
        attributes: { Tamanho: "140", Cor: "Cinza" },
      }),
    ];
    expect(variantAxes(rows)).toEqual([
      { name: "Cor", values: ["Azul", "Cinza"] },
      { name: "Tamanho", values: ["140"] },
    ]);
    expect(
      parseStoreOptions(withVariantOptions(product(), rows).metadata)[0]!.label,
    ).toBe("Cor / Tamanho");
  });

  it("não separa quando faltam atributos ou há combinações repetidas", () => {
    expect(variantAxes([variant({ attributes: { Lapela: "" } })])).toBeNull();
    expect(
      variantAxes([
        variant({ attributes: { Cor: "Azul" } }),
        variant({ id: "b", attributes: {} }),
      ]),
    ).toBeNull();
    expect(
      variantAxes([
        variant({ attributes: { Cor: "Azul" } }),
        variant({ id: "b", attributes: { Cor: "azul" } }),
      ]),
    ).toBeNull();
  });

  it("mostra as variantes ativas mesmo sem opções configuradas", () => {
    const groups = parseStoreOptions(
      withVariantOptions(product(), [
        variant(),
        variant({ id: "v2", name: "Cinza", price_override: 350 }),
      ]).metadata,
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      id: "variant",
      label: "Variante",
      required: true,
    });
    expect(groups[0]!.values.map((v) => [v.label, v.priceDelta])).toEqual([
      ["Azul", 0],
      ["Cinza", 50],
    ]);
  });

  it("sem variantes devolve o mesmo produto", () => {
    const p = product();
    expect(withVariantOptions(p, [])).toBe(p);
  });

  it("junta-se às opções configuradas, mantém outras chaves e não repete as já copiadas", () => {
    const metadata = {
      offer_page: { x: 1 },
      store_options: {
        version: 2,
        groups: [
          {
            id: "size",
            kind: "size",
            required: false,
            values: [{ label: "160", price_delta: 80 }],
          },
        ],
      },
    };
    const merged = withVariantOptions(product({ metadata }), [variant()]);
    expect(parseStoreOptions(merged.metadata).map((g) => g.id)).toEqual([
      "variant",
      "size",
    ]);
    expect(parseStoreOptions(merged.metadata)[1]).toMatchObject({
      required: false,
      values: [{ label: "160", priceDelta: 80 }],
    });
    expect(merged.metadata).toMatchObject({ offer_page: { x: 1 } });

    const copied = product({
      metadata: {
        store_options: {
          version: 2,
          groups: [{ id: "color", kind: "color", values: [{ label: "azul" }] }],
        },
      },
    });
    expect(withVariantOptions(copied, [variant()])).toBe(copied);
  });

  it("stock 0 fica indisponível, exceto em produtos «Por encomenda»", () => {
    const empty = [variant({ stock_quantity: 0 })];
    const check = (metadata: unknown) =>
      validateStoreOptionSelection(
        parseStoreOptions(
          withVariantOptions(product({ metadata }), empty).metadata,
        ),
        { variant: "Azul" },
      );
    expect(check({}).ok).toBe(false);
    expect(
      check({
        store_availability: { mode: "made_to_order", lead_time: "1 mês" },
      }).ok,
    ).toBe(true);
  });

  it("preço da variante sem IVA segue o regime do produto", () => {
    const merged = withVariantOptions(
      product({
        base_price: 100,
        tax_included: false,
        tax_rate_estimate_pct: 23,
      }),
      [variant({ price_override: 110 })],
    );
    expect(parseStoreOptions(merged.metadata)[0]!.values[0]!.priceDelta).toBe(
      12.3,
    );
  });

  it("nomes repetidos continuam distinguíveis", () => {
    const rows = [
      variant({ sku: "A" }),
      variant({ id: "v2", sku: "B" }),
      variant({ id: "v3" }),
    ];
    expect(variantChoices(rows).map((c) => c.label)).toEqual([
      "Azul",
      "Azul (B)",
      "Azul (2)",
    ]);
    expect(selectedVariant(rows, pick("Azul (B)"))?.id).toBe("v2");
  });
});

describe("checkout no servidor com variantes", () => {
  it("recusa a linha sem variante e usa preço, referência e id da variante escolhida", async () => {
    const db = fakeSupabase(
      [product()],
      [variant({ price_override: 350, sku: "CAMA-AZ" })],
    );
    await expect(
      resolveStoreProducts(db, "ws", [{ productId: "p1", quantity: 1 }]),
    ).rejects.toThrow("Escolha Variante");
    const { normalized } = await resolveStoreProducts(db, "ws", [
      { productId: "p1", quantity: 1, price: 1, options: pick("Azul") },
    ]);
    expect(normalized[0]).toMatchObject({
      unit_price: 350,
      sku: "CAMA-AZ",
      variant_id: "v1",
    });
  });

  it("não vende mais do que o stock da variante, mesmo em linhas separadas", async () => {
    const db = fakeSupabase([product()], [variant({ stock_quantity: 2 })]);
    const line = { productId: "p1", quantity: 2, options: pick("Azul") };
    await expect(resolveStoreProducts(db, "ws", [line])).resolves.toBeTruthy();
    await expect(
      resolveStoreProducts(db, "ws", [line, { ...line, quantity: 1 }]),
    ).rejects.toThrow("Disponível: 2");
  });

  it("produto sem variantes fica como antes", async () => {
    const { normalized } = await resolveStoreProducts(
      fakeSupabase([product()], []),
      "ws",
      [{ productId: "p1", quantity: 1 }],
    );
    expect(normalized[0]).toMatchObject({ unit_price: 300, sku: "CAMA" });
    expect(normalized[0]).not.toHaveProperty("variant_id");
    expect(normalized[0]).not.toHaveProperty("options");
  });
});

describe("baixa do stock da variante", () => {
  it("repete quando outro pagamento mudou o stock entretanto", async () => {
    const row = { stock_quantity: 5, track_stock: true };
    let interfere = true;
    const db = {
      from: () => {
        const filters: Record<string, unknown> = {};
        let patch: { stock_quantity: number } | null = null;
        const chain: any = {
          select: () => chain,
          update: (p: any) => ((patch = p), chain),
          eq: (k: string, v: unknown) => ((filters[k] = v), chain),
          maybeSingle: async () => {
            const data = { ...row };
            if (interfere) {
              interfere = false;
              row.stock_quantity = 4;
            }
            return { data, error: null };
          },
          then: (ok: any) => {
            const hit =
              patch && filters["stock_quantity"] === row.stock_quantity;
            if (hit) row.stock_quantity = patch!.stock_quantity;
            return Promise.resolve({
              data: hit ? [{ id: "v1" }] : [],
              error: null,
            }).then(ok);
          },
        };
        return chain;
      },
    };
    expect(await decrementVariantStock(db, "ws", "v1", 2)).toEqual({
      error: null,
    });
    expect(row.stock_quantity).toBe(2);
  });
});
