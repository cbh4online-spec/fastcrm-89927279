import { describe, expect, it } from "vitest";
import {
  ancestorIds,
  buildCategoryOptions,
  buildCategoryTree,
  eligibleParentOptions,
  findUniqueCategoryByName,
  matchExistingCategory,
  searchCategoryTree,
} from "./categoryOptions";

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


const arvore = [
  { id: "mob", name: "Mobiliário", parent_id: null, position: 0 },
  { id: "sof", name: "Sofás", parent_id: "mob", position: 0 },
  { id: "chs", name: "Chaise Longue", parent_id: "sof", position: 0 },
  { id: "acs1", name: "Acessórios", parent_id: "sof", position: 1 },
  { id: "cam", name: "Camas", parent_id: null, position: 1 },
  { id: "acs2", name: "Acessórios", parent_id: "cam", position: 0 },
];

describe("árvore de categorias do produto", () => {
  it("constrói a hierarquia com caminhos", () => {
    const t = buildCategoryTree(arvore);
    expect(t.map((n) => n.name)).toEqual(["Mobiliário", "Camas"]);
    expect(t[0]!.children[0]!.children.map((n) => n.path)).toEqual([
      "Mobiliário › Sofás › Chaise Longue",
      "Mobiliário › Sofás › Acessórios",
    ]);
  });

  it("pesquisa sem acentos mostra as correspondências e abre as categorias acima", () => {
    const t = buildCategoryTree(arvore);
    const r = searchCategoryTree(t, "chaise")!;
    expect([...r.show].sort()).toEqual(["chs", "mob", "sof"]);
    expect([...r.expand].sort()).toEqual(["mob", "sof"]);
    expect(searchCategoryTree(t, "   ")).toBeNull();
    const sofas = searchCategoryTree(t, "sofas")!; // sem acento
    expect(sofas.show.has("chs")).toBe(true); // subcategorias da encontrada ficam escolhíveis
  });

  it("abre a árvore até à categoria escolhida", () => {
    expect(ancestorIds(buildCategoryTree(arvore), "chs")).toEqual(["mob", "sof"]);
    expect(ancestorIds(buildCategoryTree(arvore), null)).toEqual([]);
  });

  it("nome repetido em dois ramos não é adivinhado", () => {
    expect(findUniqueCategoryByName("acessórios", arvore)).toBeNull();
    expect(findUniqueCategoryByName(" camas ", arvore)?.id).toBe("cam");
    expect(findUniqueCategoryByName("Inexistente", arvore)).toBeNull();
  });

  it("categoria superior: exclui a própria e as suas subcategorias", () => {
    expect(eligibleParentOptions(arvore, "sof").map((o) => o.id)).toEqual(["mob", "cam", "acs2"]);
    expect(eligibleParentOptions(arvore).map((o) => o.id)).toHaveLength(6);
  });
});
