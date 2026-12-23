import { describe, expect, it } from "vitest";
import { reviewLegacyStoreCategories } from "./legacyStoreCategories";

describe("reviewLegacyStoreCategories", () => {
  const central = [
    { id: "c1", name: "Sofás", parent_id: "m" },
    { id: "c2", name: "Acessórios", parent_id: "a" },
    { id: "c3", name: "acessorios", parent_id: "b" },
  ];

  it("classifica por nome exato (sem acentos/maiúsculas) e nunca por semelhança", () => {
    const r = reviewLegacyStoreCategories(
      [
        { id: "l1", name: "SOFAS" },
        { id: "l2", name: "Acessórios" },
        { id: "l3", name: "Sofás - Chaise Longue" },
      ],
      central,
    );
    expect(r.map((x) => x.status)).toEqual(["existe", "varias", "nao_existe"]);
    expect(r[0]!.matches.map((m) => m.id)).toEqual(["c1"]);
    expect(r[1]!.matches).toHaveLength(2);
    expect(r[2]!.matches).toHaveLength(0);
  });
});
