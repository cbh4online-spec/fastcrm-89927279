import { describe, expect, it } from "vitest";
import { buildExistingProductPatch } from "./existingProductPatch";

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
