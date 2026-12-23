import { describe, expect, it } from "vitest";
import {
  categoryBranchNames,
  countProductsByCategory,
} from "../categoryCounts";

const categories = [
  { id: "a", name: "Alarmes", parent_id: null },
  { id: "k", name: "Kits", parent_id: "a" },
  { id: "k1", name: "Kits sem fios", parent_id: "k" },
  { id: "v", name: "Vídeo", parent_id: null },
];

describe("contagem de produtos por categoria", () => {
  it("soma todos os níveis e separa ativos do total", () => {
    const rows = [
      ...Array.from({ length: 1500 }, () => ({
        category: "Kits sem fios",
        status: "active",
      })),
      { category: "Kits", status: "archived" },
      { category: "Alarmes", status: "active" },
      { category: "Desconhecida", status: "active" },
      { category: null, status: "active" },
    ];
    const c = countProductsByCategory(categories, rows);
    expect(c.get("a")).toEqual({ active: 1501, total: 1502, ownTotal: 1 });
    expect(c.get("k")).toEqual({ active: 1500, total: 1501, ownTotal: 1 });
    expect(c.get("v")).toEqual({ active: 0, total: 0, ownTotal: 0 });
  });

  it("devolve os nomes do ramo inteiro", () => {
    expect(categoryBranchNames(categories, "a")).toEqual([
      "Alarmes",
      "Kits",
      "Kits sem fios",
    ]);
    expect(categoryBranchNames(categories, "v")).toEqual(["Vídeo"]);
    expect(categoryBranchNames(categories, "x")).toEqual([]);
  });
});
