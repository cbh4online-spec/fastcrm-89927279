import { describe, expect, it } from "vitest";
import type { Product } from "@/types/product";
import { compactCode, filterInvoiceProducts } from "../productPicker";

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
    expect(filterInvoiceProducts(catalog, { search: "  aj-keypad-w " })[0].id).toBe("2");
    expect(filterInvoiceProducts(catalog, { search: "AJ KEYPAD W" })[0].id).toBe("2");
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
