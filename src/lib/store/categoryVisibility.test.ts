import { describe, expect, it } from "vitest";
import {
  visibleCategoryIds,
  visibleRoots,
  publicCategoryLabel,
  categoryStoreStatus,
  type CategoryNode,
} from "./categoryTree";
import { visibleCategoryIds as sharedVisibleCategoryIds } from "../../../supabase/functions/_shared/storeCategoryVisibility";
import { applyClientFilters } from "./catalogClientFilters";
import { buildStorefrontProductSearchFilter } from "./productSearch";

const W = "ws-loja";
const O = "ws-outra";
type Node = CategoryNode & { is_active?: boolean | undefined };
const tree: Node[] = [
  { id: "mob", workspace_id: W, parent_id: null, name: "Mobiliário", store_visible: true },
  { id: "sofas", workspace_id: W, parent_id: "mob", name: "Sofás", store_visible: true },
  { id: "chaise", workspace_id: W, parent_id: "sofas", name: "Chaise Longue", store_visible: true },
  { id: "camas", workspace_id: W, parent_id: null, name: "Camas", store_visible: false },
  { id: "estofada", workspace_id: W, parent_id: "camas", name: "Cama Estofada", store_visible: true },
  { id: "canto", workspace_id: W, parent_id: "sofas", name: "Canto", store_visible: false },
  { id: "velha", workspace_id: W, parent_id: null, name: "Antiga", store_visible: true, is_active: false },
  { id: "velha-filha", workspace_id: W, parent_id: "velha", name: "Filha da antiga", store_visible: true },
  { id: "orfa", workspace_id: W, parent_id: "nao-veio-na-leitura", name: "Órfã", store_visible: true },
  // Outro workspace, mesmo id-pai: nunca conta para esta loja
  { id: "intrusa", workspace_id: O, parent_id: "mob", name: "Intrusa", store_visible: true },
  { id: "outra-raiz", workspace_id: O, parent_id: null, name: "Outra", store_visible: true },
];

describe("visibilidade de categorias na loja online", () => {
  const visible = visibleCategoryIds(tree as never, W);

  it("categorias visíveis e as suas subcategorias visíveis aparecem", () => {
    expect(visible.has("mob")).toBe(true);
    expect(visible.has("sofas")).toBe(true);
    expect(visible.has("chaise")).toBe(true);
  });

  it("categoria oculta não aparece", () => {
    expect(visible.has("camas")).toBe(false);
    expect(visible.has("canto")).toBe(false);
  });

  it("subcategoria visível com categoria superior oculta não aparece", () => {
    expect(visible.has("estofada")).toBe(false);
  });

  it("categoria superior inativa ou ausente da leitura esconde as filhas", () => {
    expect(visible.has("velha")).toBe(false);
    expect(visible.has("velha-filha")).toBe(false);
    expect(visible.has("orfa")).toBe(false);
  });

  it("isola por workspace", () => {
    expect(visible.has("intrusa")).toBe(false);
    expect(visible.has("outra-raiz")).toBe(false);
    expect(visibleCategoryIds(tree as never, O)).toEqual(new Set(["outra-raiz"]));
    // Menu: raízes com o próprio interruptor ligado (a RPC já não devolve inativas)
    expect(visibleRoots(tree, W).map((c) => c.id)).toEqual(["mob", "velha"]);
  });

  it("categorias existentes sem alteração (store_visible por omissão true) continuam visíveis", () => {
    const legado = [{ id: "a", workspace_id: W, parent_id: null, name: "A", store_visible: true }];
    expect(visibleCategoryIds(legado, W).has("a")).toBe(true);
  });

  it("não entra em ciclo com dados inconsistentes", () => {
    const ciclo = [
      { id: "x", workspace_id: W, parent_id: "y", name: "X", store_visible: true },
      { id: "y", workspace_id: W, parent_id: "x", name: "Y", store_visible: true },
    ];
    expect(visibleCategoryIds(ciclo, W).size).toBe(0);
  });

  it("a regra da loja é a mesma das funções públicas (sitemap, feed)", () => {
    expect(visibleCategoryIds).toBe(sharedVisibleCategoryIds);
  });
});

describe("categoria nas páginas públicas do produto", () => {
  const visible = visibleCategoryIds(tree as never, W);

  it("mostra a categoria visível", () => {
    expect(publicCategoryLabel({ category: "Chaise Longue", store_category_id: "chaise" }, visible)).toBe("Chaise Longue");
  });

  it("não mostra categoria oculta nem por baixo de uma oculta", () => {
    expect(publicCategoryLabel({ category: "Camas", store_category_id: "camas" }, visible)).toBeNull();
    expect(publicCategoryLabel({ category: "Cama Estofada", store_category_id: "estofada" }, visible)).toBeNull();
  });

  it("não mostra nada enquanto a árvore carrega", () => {
    expect(publicCategoryLabel({ category: "Chaise Longue", store_category_id: "chaise" }, undefined)).toBeNull();
  });

  it("produto sem ligação a categoria (ex.: C2C) mantém o texto", () => {
    expect(publicCategoryLabel({ category: "Usados", store_category_id: null }, visible)).toBe("Usados");
    expect(publicCategoryLabel({ category: null, store_category_id: "chaise" }, visible)).toBeNull();
  });
});

describe("pesquisa e listagem de produtos não dependem da visibilidade da categoria", () => {
  const produtos = [
    { id: "p1", name: "Cama Estofada Concept", category: "Cama Estofada", store_category_id: "estofada", base_price: 300 },
    { id: "p2", name: "Chaise Nova", category: "Chaise Longue", store_category_id: "chaise", base_price: 500 },
  ];

  it("filtros do catálogo mantêm produtos de categorias ocultas", () => {
    expect(applyClientFilters(produtos, {}).map((p) => p.id)).toEqual(["p1", "p2"]);
  });

  it("o filtro de pesquisa do servidor não usa categorias", () => {
    const f = buildStorefrontProductSearchFilter("cama estofada");
    expect(f).not.toMatch(/store_category_id|store_visible/);
    expect(f.length).toBeGreaterThan(0);
  });
});

describe("estado no backoffice (Produtos → Categorias)", () => {
  const status = categoryStoreStatus(tree, W);

  it("mostra o caminho e o motivo de ocultação herdada", () => {
    expect(status.get("chaise")).toMatchObject({ path: "Mobiliário › Sofás › Chaise Longue", own: true, effective: true });
    expect(status.get("estofada")).toMatchObject({
      own: true,
      effective: false,
      blockedBy: { name: "Camas", reason: "hidden" },
    });
    expect(status.get("velha-filha")?.blockedBy).toEqual({ name: "Antiga", reason: "inactive" });
    expect(status.get("canto")).toMatchObject({ own: false, effective: false });
  });

  it("ignora categorias de outro workspace", () => {
    expect(status.has("intrusa")).toBe(false);
  });
});
