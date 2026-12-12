import { describe, expect, it } from "vitest";
import { buildCategoryOptions, matchExistingCategory } from "./categoryOptions";

const cats = [
  { id: "m", name: "Mobiliário", parent_id: null, position: 1 },
  { id: "s", name: "Sofás", parent_id: "m", position: 0 },
  { id: "c", name: "Chaise Longue", parent_id: "s", position: 0 },
  { id: "e", name: "Cama Estofada", parent_id: null, position: 0 },
  { id: "o", name: "Órfã", parent_id: "apagada", position: 5, is_active: false },
];

describe("buildCategoryOptions", () => {
  it("ordena em árvore e mostra o caminho completo", () => {
    const opts = buildCategoryOptions(cats);
    expect(opts.map((o) => o.label)).toEqual([
      "Cama Estofada",
      "Mobiliário",
      "Mobiliário › Sofás",
      "Mobiliário › Sofás › Chaise Longue",
      "Órfã",
    ]);
    expect(opts.find((o) => o.label.endsWith("Chaise Longue"))).toMatchObject({ value: "Chaise Longue", depth: 2 });
    expect(opts.find((o) => o.value === "Órfã")?.inactive).toBe(true);
  });

  it("mantém o valor antigo do produto quando já não existe, assinalado", () => {
    const opts = buildCategoryOptions(cats, "Sofas - Canto");
    expect(opts[0]).toMatchObject({ value: "Sofas - Canto", missing: true });
  });

  it("não duplica o valor atual quando existe (sem distinguir maiúsculas)", () => {
    const opts = buildCategoryOptions(cats, " cama estofada ");
    expect(opts.filter((o) => o.missing)).toHaveLength(0);
    expect(opts).toHaveLength(5);
  });

  it("não entra em ciclo e mantém escolhíveis as categorias inconsistentes", () => {
    const opts = buildCategoryOptions([
      { id: "a", name: "A", parent_id: "b" },
      { id: "b", name: "B", parent_id: "a" },
    ]);
    expect(opts.map((o) => o.value)).toEqual(["A", "B"]);
  });
});

describe("matchExistingCategory", () => {
  it("devolve o nome canónico de uma categoria existente", () => {
    expect(matchExistingCategory("  sofás ", cats)).toBe("Sofás");
  });
  it("recusa categorias inexistentes ou vazias", () => {
    expect(matchExistingCategory("Sofas", cats)).toBeNull();
    expect(matchExistingCategory("", cats)).toBeNull();
    expect(matchExistingCategory(undefined, cats)).toBeNull();
  });
});
