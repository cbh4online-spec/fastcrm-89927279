import { describe, expect, it } from "vitest";
import { applyImportPrecedence, buildExistingProductPatch } from "./existingProductPatch";

describe("buildExistingProductPatch", () => {
  it("não substitui nome, preço nem estado quando faltam no ficheiro", () => {
    const patch = buildExistingProductPatch(
      { name: "FIBRA-KEYPAD-B-NF", base_price: 0, status: "active", product_type: "physical" },
      "fibra-keypad-b-nf",
    );
    expect(patch).toEqual({ product_type: "physical" });
  });

  it("grava os valores realmente fornecidos", () => {
    const patch = buildExistingProductPatch(
      { name: "Teclado com fios", base_price: 106.38, barcode: "4823114000000", category: undefined, short_description: "  " },
      "FIBRA-KEYPAD-B-NF",
    );
    expect(patch).toEqual({ name: "Teclado com fios", base_price: 106.38, barcode: "4823114000000" });
  });

  it("ignora preços negativos ou não numéricos", () => {
    expect(buildExistingProductPatch({ base_price: -1 }, "A")).toEqual({});
    expect(buildExistingProductPatch({ base_price: "12" }, "A")).toEqual({});
  });
});

describe("applyImportPrecedence (reimportação)", () => {
  it("junta especificações sem apagar nem substituir as manuais", () => {
    const patch = applyImportPrecedence(
      { specifications: { Cor: "Preto", Tipo: "Sirene", Gama: "Linha de base" } },
      { specifications: { color: "Preto mate", Garantia: "3 anos", Tipo: "" } },
    );
    expect(patch["specifications"]).toEqual({ color: "Preto mate", Garantia: "3 anos", Tipo: "Sirene", Gama: "Linha de base" });
  });

  it("não grava nada quando a reimportação não traz novidades", () => {
    const existing = { specifications: { Cor: "Preto", Tipo: "Sirene" }, metadata: { additional_spec_keys: [] } };
    const patch = applyImportPrecedence(
      { specifications: { Cor: "Preto", Tipo: "Sirene" }, metadata: { additional_spec_keys: [] }, base_price: 10 },
      existing,
    );
    expect(patch).toEqual({ base_price: 10 });
  });

  it("mantém as outras chaves da metadata (opções, disponibilidade) e une as chaves adicionais", () => {
    const patch = applyImportPrecedence(
      { specifications: { Alimentacion: "Bateria" }, metadata: { additional_spec_keys: ["Alimentacion"] } },
      {
        specifications: { "Frecuencia radio": "868 MHz" },
        metadata: { store_availability: { mode: "in_stock" }, additional_spec_keys: ["Frecuencia radio", "Removida"] },
      },
    );
    expect(patch["metadata"]).toEqual({
      store_availability: { mode: "in_stock" },
      additional_spec_keys: ["Frecuencia radio", "Alimentacion"],
    });
  });

  it("campos fill-only só preenchem quando o produto está vazio", () => {
    expect(applyImportPrecedence({ brand: "AJAX", category: "Acessórios" }, { brand: "Ajax Systems", category: "" }, ["brand", "category"]))
      .toEqual({ category: "Acessórios" });
    expect(applyImportPrecedence({ category: "Acessórios" }, { category: "Sirenes" }))
      .toEqual({ category: "Acessórios" });
  });

  it("resolve rótulos adicionais para a chave já existente com outro formato", () => {
    const patch = applyImportPrecedence(
      { specifications: { "Frecuencia radio": "868 MHz" }, metadata: { additional_spec_keys: ["Frecuencia radio"] } },
      { specifications: { frecuencia_radio: "433 MHz" }, metadata: {} },
    );
    expect(patch["specifications"]).toBeUndefined();
    expect(patch["metadata"]).toEqual({ additional_spec_keys: ["frecuencia_radio"] });
  });
});
