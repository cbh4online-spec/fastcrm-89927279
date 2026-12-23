import { describe, expect, it } from "vitest";
import {
  activePromotions,
  bestSellerIds,
  orderByIds,
} from "./homeProductLists";

describe("faixas da página inicial", () => {
  it("mais vendidos: por unidades, sem vendas = vazio", () => {
    expect(bestSellerIds(new Map())).toEqual([]);
    expect(bestSellerIds(undefined)).toEqual([]);
    expect(
      bestSellerIds(
        new Map([
          ["b", 2],
          ["a", 5],
          ["c", 2],
          ["z", 0],
        ]),
      ),
    ).toEqual(["a", "b", "c"]);
  });

  it("produtos lidos por id voltam pela ordem de vendas; esgotados e em falta saem", () => {
    const rows = [
      { id: "b", stock_status: "available" },
      { id: "a", stock_status: "out_of_stock" },
      { id: "c", stock_status: null },
    ];
    expect(orderByIds(rows, ["a", "c", "x", "b"]).map((r) => r.id)).toEqual([
      "c",
      "b",
    ]);
  });

  it("promoções: só com preço anterior real acima do preço e dentro das datas; maior desconto primeiro", () => {
    const now = Date.now();
    const iso = (d: number) => new Date(now + d * 86_400_000).toISOString();
    const rows = [
      { id: "10pc", base_price: 90, compare_at_price: 100 },
      {
        id: "50pc",
        base_price: 50,
        compare_at_price: 100,
        promo_end_at: iso(3),
      },
      { id: "igual", base_price: 100, compare_at_price: 100 },
      {
        id: "acabou",
        base_price: 10,
        compare_at_price: 100,
        promo_end_at: iso(-1),
      },
      {
        id: "futura",
        base_price: 10,
        compare_at_price: 100,
        promo_start_at: iso(2),
      },
      {
        id: "esgotado",
        base_price: 10,
        compare_at_price: 100,
        stock_status: "out_of_stock",
      },
      { id: "sem", base_price: 10, compare_at_price: null },
    ];
    expect(activePromotions(rows).map((r) => r.id)).toEqual(["50pc", "10pc"]);
  });
});
