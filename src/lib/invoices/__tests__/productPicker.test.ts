import { describe, expect, it } from "vitest";
import type { Product } from "@/types/product";
import { categoryLevel, categoryScope, compactCode, filterInvoiceProducts, isFlatCategoryList } from "../productPicker";

const p = (id: string, name: string, sku: string | null, category: string | null = null): Product =>
  ({ id, name, sku, category, barcode: null } as unknown as Product);

const catalog = [
  p("1", "Teclado sem fios KeyPad Plus", "AJ-KEYPADPLUS-W", "Acessórios de Segurança"),
  p("2", "Teclado sem fios KeyPad", "AJ-KEYPAD-W", "Acessórios de Segurança"),
  p("3", "Teclado sem fios KeyPad preto", "AJ-KEYPAD-B", "Acessórios de Segurança"),
  p("4", "Abreporta elétrico", "AB-100", "Abreportas elétricos"),
];

describe("filterInvoiceProducts", () => {
  it("pesquisa por código exato: encontra o produto pelo SKU e põe-no em primeiro", () => {
    const out = filterInvoiceProducts(catalog, { search: "AJ-KEYPAD-W" });
    expect(out.map((x) => x.id)).toEqual(["2"]);
  });

  it("ignora maiúsculas, espaços à volta e hífenes trocados por espaços", () => {
    expect(filterInvoiceProducts(catalog, { search: "  aj-keypad-w " })[0]!.id).toBe("2");
    expect(filterInvoiceProducts(catalog, { search: "AJ KEYPAD W" })[0]!.id).toBe("2");
    expect(filterInvoiceProducts(catalog, { search: "ajkeypadw" }).map((x) => x.id)).toEqual(["2"]);
  });

  it("pesquisa parcial: devolve todos os que contêm o termo, com o código que começa pelo termo à frente", () => {
    const out = filterInvoiceProducts(catalog, { search: "AJ-KEYPAD" });
    expect(out.map((x) => x.id).sort()).toEqual(["1", "2", "3"]);
    expect(filterInvoiceProducts(catalog, { search: "keypad" }).map((x) => x.id)).toEqual(["1", "2", "3"]);
  });

  it("produto inexistente: lista vazia, mesmo que o servidor ainda devolva resultados antigos", () => {
    expect(filterInvoiceProducts(catalog, { search: "AJ-NAOEXISTE-Z" })).toEqual([]);
  });

  it("sem pesquisa mantém a ordem e aplica só a categoria", () => {
    expect(filterInvoiceProducts(catalog, { search: "" }).map((x) => x.id)).toEqual(["1", "2", "3", "4"]);
    expect(filterInvoiceProducts(catalog, { category: "Abreportas elétricos" }).map((x) => x.id)).toEqual(["4"]);
  });

  it("compactCode", () => {
    expect(compactCode(" AJ-KeyPad_W ")).toBe("ajkeypadw");
  });
});

describe("pedido ao servidor", () => {
  it("o código com hífenes chega ao filtro search_norm (que inclui o SKU) sem ser partido", async () => {
    const { searchNormWords } = await import("@/lib/search/searchNorm");
    expect(searchNormWords("AJ-KEYPAD-W")).toEqual(["aj-keypad-w"]);
    expect(searchNormWords(" aj keypad w ")).toEqual(["aj", "keypad", "w"]);
  });
});


const W = "ws";
const cats = [
  { id: "seg", workspace_id: W, name: "Segurança", parent_id: null },
  { id: "tec", workspace_id: W, name: "Teclados", parent_id: "seg" },
  { id: "det", workspace_id: W, name: "Detetores", parent_id: "seg" },
  { id: "pir", workspace_id: W, name: "PIR com câmara", parent_id: "det" },
  { id: "abr", workspace_id: W, name: "Abreportas", parent_id: null },
  { id: "orf", workspace_id: W, name: "Órfã", parent_id: "apagada" },
];

describe("navegação por categorias (parent_id)", () => {
  it("sem categoria aberta mostra só as de topo (e as órfãs)", () => {
    const { path, children } = categoryLevel(cats, null);
    expect(path).toEqual([]);
    expect(children.map((c) => c.id)).toEqual(["seg", "abr", "orf"]);
  });

  it("ao abrir uma categoria mostra só as subcategorias dela e o caminho", () => {
    expect(categoryLevel(cats, "seg").children.map((c) => c.id)).toEqual(["tec", "det"]);
    const lvl = categoryLevel(cats, "pir");
    expect(lvl.path.map((c) => c.name)).toEqual(["Segurança", "Detetores", "PIR com câmara"]);
    expect(lvl.children).toEqual([]);
  });

  it("dados planos são detetados e não se inventa hierarquia pelos nomes", () => {
    const flat = [
      { id: "a", workspace_id: W, name: "Acessórios de Segurança", parent_id: null },
      { id: "b", workspace_id: W, name: "Acessórios de Segurança / Ajax Fibra", parent_id: null },
    ];
    expect(isFlatCategoryList(flat)).toBe(true);
    expect(categoryLevel(flat, null).children).toHaveLength(2);
    expect(categoryLevel(flat, "a").children).toEqual([]);
    expect(isFlatCategoryList(cats)).toBe(false);
  });

  it("filtrar por uma categoria inclui as subcategorias; por subcategoria aceita categoria=pai + subcategoria", () => {
    const prods = [
      { id: "k", name: "KeyPad", sku: "AJ-KEYPAD-W", category: "Teclados" },
      { id: "m", name: "MotionCam", sku: "AJ-MOTIONCAM-W", category: "PIR com câmara" },
      { id: "m2", name: "MotionCam PhOD", sku: "AJ-MOTIONCAM-PHOD-B", category: "Segurança", subcategory: "PIR com câmara" },
      { id: "x", name: "Abreporta", sku: "AB-1", category: "Abreportas" },
      { id: "y", name: "Outro", sku: "Z-1", category: "Abreportas", subcategory: "PIR com câmara" },
    ] as unknown as Product[];
    expect(filterInvoiceProducts(prods, { category: categoryScope(cats, "seg") }).map((p) => p.id)).toEqual(["k", "m", "m2"]);
    expect(filterInvoiceProducts(prods, { category: categoryScope(cats, "pir") }).map((p) => p.id)).toEqual(["m", "m2"]);
    expect(categoryScope(cats, null)).toBeNull();
  });

  it("pesquisa por código sem categoria: AJ-MOTIONCAM (parcial) e AJ-MOTIONCAM-PHOD-B (exato)", () => {
    const prods = [
      p("m", "MotionCam", "AJ-MOTIONCAM-W"),
      p("m2", "MotionCam PhOD", "AJ-MOTIONCAM-PHOD-B"),
      p("k", "KeyPad", "AJ-KEYPAD-W"),
    ];
    expect(filterInvoiceProducts(prods, { search: "AJ-MOTIONCAM" }).map((x) => x.id)).toEqual(["m", "m2"]);
    expect(filterInvoiceProducts(prods, { search: "AJ-MOTIONCAM-PHOD-B" }).map((x) => x.id)).toEqual(["m2"]);
  });
});
