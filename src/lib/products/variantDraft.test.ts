import { describe, expect, it } from "vitest";
import type { ProductVariant } from "@/hooks/useProductVariants";
import {
  addAxisValues,
  draftFromVariants,
  draftProblem,
  parseMoney,
  removeAxisValue,
  rowName,
  syncRows,
  variantChanges,
  type AxisDraft,
} from "@/lib/products/variantDraft";

const variant = (over: Partial<ProductVariant>): ProductVariant => ({
  id: "v1",
  product_id: "p1",
  workspace_id: "w1",
  name: "Azul",
  sku: null,
  price_override: null,
  stock_quantity: 0,
  stock_reserved: 0,
  track_stock: false,
  attributes: {},
  is_active: true,
  sort_order: 0,
  created_at: "",
  updated_at: "",
  ...over,
});
const axis = (name: string, ...labels: string[]): AxisDraft => ({
  key: name,
  name,
  values: labels.map((label) => ({ key: `${name}:${label}`, label })),
});

describe("rascunho das variantes na ficha", () => {
  it("cria uma variante por combinação, com os atributos preenchidos", () => {
    const axes = [axis("Cor", "Azul", "Cinza"), axis("Tamanho", "140", "160")];
    const { visible } = syncRows(axes, []);
    const { create } = variantChanges(axes, visible, [], []);
    expect(create.map((v) => v.name)).toEqual([
      "Azul / 140",
      "Azul / 160",
      "Cinza / 140",
      "Cinza / 160",
    ]);
    expect(create[1]).toMatchObject({
      attributes: { Cor: "Azul", Tamanho: "160" },
      track_stock: false,
      price_override: null,
      sort_order: 1,
    });
  });

  it("não grava nada quando nada mudou", () => {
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
        sort_order: 1,
      }),
    ];
    const draft = draftFromVariants(rows);
    expect(draft.axes.map((a) => a.name)).toEqual(["Cor", "Tamanho"]);
    const { visible } = syncRows(draft.axes, draft.rows);
    expect(variantChanges(draft.axes, visible, rows, draft.ignoredIds)).toEqual(
      { create: [], update: [], remove: [], releaseSku: [] },
    );
  });

  it("uma escolha nova mantém as variantes existentes no primeiro valor", () => {
    const rows = [
      variant({
        id: "a",
        attributes: { Cor: "Azul" },
        price_override: 359.99,
        sku: "AZ",
      }),
    ];
    const draft = draftFromVariants(rows);
    const axes = [...draft.axes, axis("Tamanho", "140", "160")];
    const { visible } = syncRows(axes, draft.rows);
    const changes = variantChanges(axes, visible, rows, []);
    expect(changes.update).toMatchObject([{ id: "a", name: "Azul / 140" }]);
    expect(changes.create).toMatchObject([
      { name: "Azul / 160", price_override: null },
    ]);
    expect(changes.remove).toEqual([]);
  });

  it("corrigir o texto de um valor mantém a variante; retirá-lo e voltar a pô-lo recupera a linha", () => {
    const rows = [
      variant({ id: "a", name: "Azull", attributes: { Cor: "Azull" } }),
      variant({
        id: "b",
        name: "Cinza",
        attributes: { Cor: "Cinza" },
        sort_order: 1,
      }),
    ];
    const draft = draftFromVariants(rows);
    const fixed = draft.axes.map((a) => ({
      ...a,
      values: a.values.map((v) =>
        v.label === "Azull" ? { ...v, label: "Azul" } : v,
      ),
    }));
    expect(
      variantChanges(fixed, syncRows(fixed, draft.rows).visible, rows, []),
    ).toMatchObject({
      create: [],
      update: [{ id: "a", name: "Azul" }],
      remove: [],
    });
    const without = draft.axes.map((a) => ({
      ...a,
      values: a.values.slice(0, 1),
    }));
    const removed = syncRows(without, draft.rows);
    expect(
      variantChanges(without, removed.visible, rows, []).remove.map(
        (v) => v.id,
      ),
    ).toEqual(["b"]);
    expect(syncRows(draft.axes, removed.rows).visible.map((r) => r.id)).toEqual(
      ["a", "b"],
    );
  });

  it("variantes antigas sem atributos coerentes pedem um nome e mostram os textos perdidos", () => {
    const rows = [
      variant({
        id: "a",
        name: "Tecido",
        attributes: { Lapela: "", "Pele de Frango": "" },
      }),
      variant({ id: "b", name: "Azul" }),
    ];
    const draft = draftFromVariants(rows);
    const { visible } = syncRows(draft.axes, draft.rows);
    expect(draft).toMatchObject({
      legacy: true,
      orphanTexts: ["Lapela", "Pele de Frango"],
    });
    expect(visible.map((r) => rowName(draft.axes, r))).toEqual([
      "Tecido",
      "Azul",
    ]);
    expect(draftProblem(draft.axes, visible)).toContain("Dê um nome");
  });

  it("não põe à venda combinações que nunca existiram", () => {
    const rows = [
      variant({
        id: "a",
        name: "Azul / 140",
        attributes: { Cor: "Azul", Tamanho: "140" },
      }),
      variant({
        id: "b",
        name: "Cinza / 160",
        attributes: { Cor: "Cinza", Tamanho: "160" },
        sort_order: 3,
      }),
    ];
    const draft = draftFromVariants(rows);
    const { visible } = syncRows(draft.axes, draft.rows);
    expect(visible.map((r) => r.active)).toEqual([true, false, false, true]);
    const edited = visible.map((r) =>
      r.id === "a" ? { ...r, price: "10" } : r,
    );
    expect(variantChanges(draft.axes, edited, rows, [])).toMatchObject({
      create: [],
      update: [{ id: "a" }],
      remove: [],
    });
    const enabled = visible.map((r) => ({ ...r, active: true }));
    expect(variantChanges(draft.axes, enabled, rows, []).create).toHaveLength(
      2,
    );
  });

  it("escrever de novo um valor retirado recupera a variante", () => {
    const rows = [variant({ id: "a", attributes: { Cor: "Azul" }, sku: "AZ" })];
    const draft = draftFromVariants(rows);
    const axes = [
      addAxisValues(
        removeAxisValue(draft.axes[0]!, draft.axes[0]!.values[0]!.key),
        ["azul "],
      ),
    ];
    const { visible } = syncRows(axes, draft.rows);
    expect(visible).toMatchObject([{ id: "a", sku: "AZ" }]);
  });

  it("não repõe o stock vendido enquanto a ficha estava aberta", () => {
    const rows = [
      variant({
        id: "a",
        attributes: { Cor: "Azul" },
        track_stock: true,
        stock_quantity: 10,
      }),
      variant({
        id: "b",
        name: "Cinza",
        attributes: { Cor: "Cinza" },
        track_stock: true,
        stock_quantity: 10,
        sort_order: 1,
      }),
    ];
    const draft = draftFromVariants(rows);
    const visible = syncRows(draft.axes, draft.rows).visible.map((r) =>
      r.id === "a" ? { ...r, sku: "NOVO" } : r,
    );
    const now = rows.map((v) => ({ ...v, stock_quantity: 9 }));
    expect(variantChanges(draft.axes, visible, now, []).update).toEqual([
      { id: "a", sku: "NOVO" },
    ]);
  });

  it("trocar SKU entre variantes liberta-os primeiro", () => {
    const rows = [
      variant({ id: "a", attributes: { Cor: "Azul" }, sku: "X" }),
      variant({
        id: "b",
        name: "Cinza",
        attributes: { Cor: "Cinza" },
        sku: "Y",
        sort_order: 1,
      }),
    ];
    const draft = draftFromVariants(rows);
    const visible = syncRows(draft.axes, draft.rows).visible.map((r) => ({
      ...r,
      sku: r.id === "a" ? "Y" : "X",
    }));
    expect(variantChanges(draft.axes, visible, rows, []).releaseSku).toEqual([
      "a",
      "b",
    ]);
  });

  it("recusa preços e stock inválidos, repetidos e combinações a mais", () => {
    const axes = [axis("Cor", "Azul", "Cinza")];
    const [first, second] = syncRows(axes, []).visible;
    expect(draftProblem(axes, [first!, second!])).toBeNull();
    expect(draftProblem(axes, [{ ...first!, price: "abc" }])).toContain(
      "Preço inválido",
    );
    expect(draftProblem(axes, [{ ...first!, stock: "1,5" }])).toContain(
      "Stock inválido",
    );
    expect(
      draftProblem(axes, [
        { ...first!, sku: "X" },
        { ...second!, sku: "x" },
      ]),
    ).toContain("SKU");
    expect(draftProblem([axis("Cor", "Azul", "azul")], [])).toContain(
      "repetido",
    );
    const many = axis("Cor", ...Array.from({ length: 61 }, (_, i) => `c${i}`));
    expect(draftProblem([many], [])).toContain("máximo");
  });

  it("lê preços à portuguesa", () => {
    expect([
      parseMoney("1.299,90"),
      parseMoney("359.99"),
      parseMoney("0"),
      parseMoney("-5"),
      parseMoney("x"),
    ]).toEqual([1299.9, 359.99, 0, null, null]);
  });
});
