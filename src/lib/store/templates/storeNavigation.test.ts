import { describe, expect, it } from "vitest";
import {
  buildStoreNavTree,
  flattenNav,
  hiddenSelections,
  productCountsWithDescendants,
  resolveFurnitureLayout,
  type NavCategory,
} from "./storeNavigation";
import { parseTemplateConfig } from "./storeTemplates";

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const C = (n: number) =>
  `c0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const cat = (
  n: number,
  name: string,
  parent: number | null = null,
  extra: Partial<NavCategory> = {},
): NavCategory => ({
  id: C(n),
  workspace_id: WS,
  parent_id: parent ? C(parent) : null,
  name,
  store_visible: true,
  ...extra,
});

// Sala (1) › Sofás (2) › Sofás-cama (3); Sala › Mesas de centro (4)
// Quarto (5, OCULTO) › Camas (6, visível mas por baixo de oculta)
// Cozinha (7) › Bancos (8, OCULTA)
// Escritório (9, INATIVA) › Cadeiras (10)
// Outra loja: Jardim (11, WS2), e uma «filha» de Sala noutro workspace (12)
const nodes: NavCategory[] = [
  cat(1, "Sala", null, { position: 1 }),
  cat(2, "Sofás", 1),
  cat(3, "Sofás-cama", 2),
  cat(4, "Mesas de centro", 1),
  cat(5, "Quarto", null, { store_visible: false, position: 2 }),
  cat(6, "Camas", 5),
  cat(7, "Cozinha", null, { position: 3 }),
  cat(8, "Bancos", 7, { store_visible: false }),
  cat(9, "Escritório", null, { is_active: false }),
  cat(10, "Cadeiras", 9),
  { ...cat(11, "Jardim"), workspace_id: WS2 },
  { ...cat(12, "Intrusa", 1), workspace_id: WS2 },
];

const products = [
  { store_category_id: C(2), workspace_id: WS },
  { store_category_id: C(3), workspace_id: WS },
  { store_category_id: C(3), workspace_id: WS },
  { store_category_id: C(4), workspace_id: WS },
  { store_category_id: C(6), workspace_id: WS },
  { store_category_id: C(7), workspace_id: WS },
  { store_category_id: C(11), workspace_id: WS2 },
  { store_category_id: C(2), workspace_id: WS2 },
];

describe("buildStoreNavTree (categorias ocultas)", () => {
  const tree = buildStoreNavTree(nodes, WS);
  const ids = new Set(flattenNav(tree).map((n) => n.id));

  it("divisões = raízes visíveis e ativas do workspace, pela posição", () => {
    expect(tree.map((n) => n.name)).toEqual(["Sala", "Cozinha"]);
  });

  it("divisão oculta esconde as subcategorias, mesmo visíveis", () => {
    expect(ids.has(C(5))).toBe(false);
    expect(ids.has(C(6))).toBe(false);
  });

  it("subcategoria oculta não aparece; inativa esconde as de baixo", () => {
    expect(ids.has(C(8))).toBe(false);
    expect(ids.has(C(9))).toBe(false);
    expect(ids.has(C(10))).toBe(false);
  });

  it("subcategorias e sub-subcategorias visíveis aparecem", () => {
    const sala = tree[0];
    expect(sala!.children.map((c) => c.name)).toEqual([
      "Mesas de centro",
      "Sofás",
    ]);
    expect(
      sala!.children.find((c) => c.id === C(2))!.children.map((c) => c.name),
    ).toEqual(["Sofás-cama"]);
  });

  it("isolamento: nunca mostra categorias de outro workspace", () => {
    expect(ids.has(C(11))).toBe(false);
    expect(ids.has(C(12))).toBe(false);
    expect(buildStoreNavTree(nodes, WS2).map((n) => n.name)).toEqual([
      "Jardim",
    ]);
  });

  it("com contagens: esconde ramos sem produtos publicados e conta descendentes uma vez", () => {
    const counts = productCountsWithDescendants(nodes, products, WS);
    expect(counts.get(C(1))).toBe(4);
    expect(counts.get(C(2))).toBe(3);
    expect(counts.has(C(11))).toBe(false);
    const withCounts = buildStoreNavTree(nodes, WS, counts);
    expect(withCounts.map((n) => [n.name, n.productCount])).toEqual([
      ["Sala", 4],
      ["Cozinha", 1],
    ]);
  });

  it("protegido contra ciclos", () => {
    const cyc = [cat(1, "A", 2), cat(2, "B", 1)];
    expect(buildStoreNavTree(cyc, WS)).toEqual([]);
  });
});

describe("resolveFurnitureLayout", () => {
  const counts = productCountsWithDescendants(nodes, products, WS);
  const tree = buildStoreNavTree(nodes, WS, counts);

  it("sem escolhas: todas as divisões, populares por nº de produtos, 3 primeiras divisões em secções", () => {
    const l = resolveFurnitureLayout(
      parseTemplateConfig({ template: "furniture" }),
      tree,
    );
    expect(l.rooms.map((r) => r.name)).toEqual(["Sala", "Cozinha"]);
    expect(l.popular.map((p) => p.name)).toEqual([
      "Sofás",
      "Sofás-cama",
      "Mesas de centro",
    ]);
    expect(l.productSections.map((s) => s.title)).toEqual(["Sala", "Cozinha"]);
  });

  it("mostra todas as categorias principais, mesmo com mais de 12", () => {
    const many = Array.from({ length: 14 }, (_, i) =>
      cat(100 + i, `Categoria ${i + 1}`, null),
    );
    const l = resolveFurnitureLayout(
      parseTemplateConfig({ template: "furniture" }),
      buildStoreNavTree(many, WS),
    );
    expect(l.rooms).toHaveLength(14);
  });

  it("escolhas ocultas, inativas ou de outro workspace são ignoradas", () => {
    const config = parseTemplateConfig({
      template: "furniture",
      rooms: [C(5), C(7), C(11)],
      popular: [C(6), C(8), C(3), C(12)],
      productSections: [
        { categoryId: C(10) },
        { categoryId: C(4), title: "Mesas" },
      ],
    });
    const l = resolveFurnitureLayout(config, tree);
    expect(l.rooms.map((r) => r.name)).toEqual(["Cozinha"]);
    expect(l.popular.map((p) => p.name)).toEqual(["Sofás-cama"]);
    expect(l.productSections.map((s) => s.title)).toEqual(["Mesas"]);
    expect(
      [...hiddenSelections(config, buildStoreNavTree(nodes, WS))].sort(),
    ).toEqual([C(5), C(11), C(6), C(8), C(12), C(10)].sort());
  });

  it("slides: a ligação a uma categoria que não aparece na loja é retirada, o slide fica", () => {
    const slide = (id: string) => ({
      title: "Slide",
      linkType: "category",
      linkValue: id,
    });
    const config = parseTemplateConfig({
      template: "tech",
      slides: [slide(C(3)), slide(C(5))],
    });
    const l = resolveFurnitureLayout(config, tree);
    expect(l.slides.map((s) => [s.linkType, s.linkValue])).toEqual([
      ["category", C(3)],
      ["none", ""],
    ]);
  });
});
