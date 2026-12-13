import { describe, it, expect } from "vitest";
import {
  cartLineId,
  formatStoreOptions,
  parseStoreOptions,
  productHasStoreOptions,
  validateStoreOptionSelection,
  withStoreOptions,
  describeOptionProblem,
} from "@/lib/store/productOptions";

const metadata = {
  offer_page: { enabled: true },
  store_options: {
    version: 1,
    groups: [
      { kind: "size", required: true, values: ["140x190", "160x200", "160x200 ", ""] },
      { kind: "fabric", required: false, values: ["Linho cinza", "Veludo azul"] },
      { kind: "material", values: [] },
      { kind: "colour", values: ["Azul"] },
    ],
  },
};

describe("opções de produto da loja (Material, Tecido, Tamanho)", () => {
  it("lê só os tipos conhecidos com valores, na ordem Material → Tecido → Tamanho, sem duplicados", () => {
    const groups = parseStoreOptions(metadata);
    expect(groups.map((g) => g.kind)).toEqual(["fabric", "size"]);
    expect(groups[1]).toEqual({
      id: "size",
      kind: "size",
      label: "Tamanho",
      required: true,
      includedInBasePrice: false,
      values: [
        { label: "140x190", priceDelta: 0, availability: null },
        { label: "160x200", priceDelta: 0, availability: null },
      ],
    });
    expect(groups[0].required).toBe(false);
  });

  it("produto sem configuração não tem opções (encomendas e carrinhos antigos continuam válidos)", () => {
    expect(parseStoreOptions(null)).toEqual([]);
    expect(parseStoreOptions({ offer_page: {} })).toEqual([]);
    expect(productHasStoreOptions({ metadata: null })).toBe(false);
    expect(validateStoreOptionSelection([], undefined).ok).toBe(true);
  });

  it("deteta opções na ficha completa e na lista leve (metadata->store_options)", () => {
    expect(productHasStoreOptions({ metadata })).toBe(true);
    expect(productHasStoreOptions({ store_options: metadata.store_options })).toBe(true);
    expect(productHasStoreOptions({ store_options: null, metadata: null })).toBe(false);
  });

  it("exige as obrigatórias e só aceita valores configurados", () => {
    const groups = parseStoreOptions(metadata);
    const missing = validateStoreOptionSelection(groups, { fabric: "Linho cinza" });
    expect(missing.ok).toBe(false);
    expect(missing.missing).toEqual(["Tamanho"]);
    expect(describeOptionProblem("Cama Alba", missing)).toBe('Escolha Tamanho para "Cama Alba".');

    const invalid = validateStoreOptionSelection(groups, { size: "180x200" });
    expect(invalid.ok).toBe(false);
    expect(invalid.invalid).toEqual(["Tamanho"]);

    const notOffered = validateStoreOptionSelection(groups, [{ kind: "size", value: "140x190" }, { kind: "material", value: "Pinho" }]);
    expect(notOffered.ok).toBe(false);
    expect(notOffered.invalid).toEqual(["Material"]);

    const ok = validateStoreOptionSelection(groups, [{ kind: "size", value: " 160X200 " }]);
    expect(ok.ok).toBe(true);
    expect(ok.options).toEqual([{ kind: "size", label: "Tamanho", value: "160x200", group: "size" }]);
    expect(ok.priceDelta).toBe(0);
  });

  it("o mesmo produto com escolhas diferentes fica em linhas diferentes do carrinho", () => {
    const a = cartLineId("p1", [{ kind: "size", label: "Tamanho", value: "160x200" }]);
    const b = cartLineId("p1", [{ kind: "size", label: "Tamanho", value: "140x190" }]);
    expect(a).not.toBe(b);
    expect(cartLineId("p1", [])).toBe("p1");
    expect(cartLineId("p1", undefined)).toBe("p1");
    // A ordem das escolhas não muda a linha
    expect(
      cartLineId("p1", [
        { kind: "size", label: "Tamanho", value: "160x200" },
        { kind: "fabric", label: "Tecido", value: "Linho" },
      ]),
    ).toBe(
      cartLineId("p1", [
        { kind: "fabric", label: "Tecido", value: "Linho" },
        { kind: "size", label: "Tamanho", value: "160x200" },
      ]),
    );
  });

  it("gravar a configuração mantém as outras chaves do metadata e remove-a quando fica vazia", () => {
    const saved = withStoreOptions(metadata, [{ kind: "material", required: true, values: ["Carvalho", "carvalho"] }]);
    expect(saved.offer_page).toEqual({ enabled: true });
    // Grava sempre na versão 2 (sem acréscimos nem disponibilidade quando não indicados)
    expect(saved.store_options).toEqual({
      version: 2,
      groups: [{ id: "material", kind: "material", required: true, included_in_base_price: false, values: [{ label: "Carvalho" }] }],
    });
    const cleared = withStoreOptions(saved, []);
    expect(cleared.store_options).toBeUndefined();
    expect(cleared.offer_page).toEqual({ enabled: true });
  });

  it("formata o resumo das escolhas", () => {
    expect(
      formatStoreOptions([
        { label: "Tecido", value: "Linho" },
        { label: "Tamanho", value: "160x200" },
      ]),
    ).toBe("Tecido: Linho · Tamanho: 160x200");
    expect(formatStoreOptions(undefined)).toBe("");
  });
});
