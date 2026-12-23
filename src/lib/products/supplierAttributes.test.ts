import { describe, expect, it } from "vitest";
import {
  fillMissingSpecs,
  mergeSupplierSpecs,
  normalizeSupplierAttributes,
  parseAttributesPayload,
  parseSupplierStock,
  getSupplierMapping,
  readAdditionalSpecKeys,
  splitAdditionalSpecs,
} from "./supplierAttributes";

const VISIOTECH_SAMPLE = {
  gama: "Linha de base",
  color: "Preto",
  uso: "EXTERIOR",
  grado: "",
  tipo: "Sirene",
  categoria: "Acessórios",
  marca: "AJAX",
  stock: "High",
};

describe("normalizeSupplierAttributes — exemplo Visiotech", () => {
  const n = normalizeSupplierAttributes(VISIOTECH_SAMPLE, "visiotech");

  it("distribui cada atributo por uma especificação individual com nome em português", () => {
    expect(n.specs.map((s) => [s.label, s.value])).toEqual([
      ["Gama", "Linha de base"],
      ["Cor", "Preto"],
      ["Utilização", "EXTERIOR"],
      ["Tipo", "Sirene"],
      ["Marca", "AJAX"],
    ]);
    expect(n.additional).toEqual([]);
  });

  it("encaminha a categoria para o seu fluxo, sem a duplicar como especificação", () => {
    expect(n.category).toBe("Acessórios");
    expect(n.specs.some((s) => s.label === "Categoria")).toBe(false);
  });

  it("interpreta o stock como nível de disponibilidade, nunca como quantidade", () => {
    expect(n.stock).toEqual({ raw: "High", level: "high", quantity: null, unrecognized: false });
    expect(n.specs.some((s) => s.label.toLowerCase() === "stock")).toBe(false);
  });

  it("omite campos vazios mas guarda o valor bruto para diagnóstico", () => {
    expect(n.emptyKeys).toEqual(["grado"]);
    expect(n.specs.some((s) => s.id === "grau")).toBe(false);
    expect(n.raw).toEqual(VISIOTECH_SAMPLE);
  });

  it("gera a ficha esperada num produto novo", () => {
    const merged = mergeSupplierSpecs({}, n);
    expect(merged.specifications).toEqual({
      Gama: "Linha de base",
      Cor: "Preto",
      "Utilização": "EXTERIOR",
      Tipo: "Sirene",
      Marca: "AJAX",
    });
    expect(merged.additionalKeys).toEqual([]);
  });
});

describe("campos vazios", () => {
  it("ignora vazios, espaços e marcadores como «-» ou «N/A»", () => {
    const n = normalizeSupplierAttributes({ grado: "", cor: "   ", tipo: "-", gama: "N/A", extra: null }, "visiotech");
    expect(n.specs).toEqual([]);
    expect(n.additional).toEqual([]);
    expect(n.emptyKeys).toEqual(["grado", "cor", "tipo", "gama", "extra"]);
    expect(mergeSupplierSpecs({}, n).specifications).toEqual({});
  });

  it("um grau preenchido aparece como «Grau»", () => {
    const n = normalizeSupplierAttributes({ grado: "Grado 2" }, "visiotech");
    expect(n.specs).toEqual([{ id: "grau", label: "Grau", value: "Grado 2", sourceKey: "grado" }]);
  });
});

describe("nomes equivalentes", () => {
  it("color e cor no mesmo registo dão uma só especificação «Cor» (fica o primeiro valor)", () => {
    const n = normalizeSupplierAttributes({ color: "Preto", cor: "Branco", Colour: "Azul" }, "visiotech");
    expect(n.specs).toEqual([{ id: "cor", label: "Cor", value: "Preto", sourceKey: "color" }]);
    expect(n.raw).toEqual({ color: "Preto", cor: "Branco", Colour: "Azul" });
  });

  it("reutiliza a chave já existente no produto (ex.: «color») em vez de criar «Cor»", () => {
    const n = normalizeSupplierAttributes({ cor: "Preto" }, "visiotech");
    const merged = mergeSupplierSpecs({ color: "" }, n);
    expect(merged.specifications).toEqual({ color: "Preto" });
    expect(merged.filled).toEqual(["color"]);
  });

  it("aceita chaves com maiúsculas e acentos (Utilização, USO)", () => {
    const n = normalizeSupplierAttributes({ USO: "Interior" }, "visiotech");
    expect(mergeSupplierSpecs({ "Utilização": "" }, n).specifications).toEqual({ "Utilização": "Interior" });
  });
});

describe("atributos desconhecidos", () => {
  it("vão para especificações adicionais, um por linha, sem se perderem", () => {
    const n = normalizeSupplierAttributes(
      { tipo: "Sirene", alimentacion: "Bateria", frecuencia_radio: "868 MHz" },
      "visiotech",
    );
    expect(n.additional).toEqual([
      { label: "Alimentacion", value: "Bateria", sourceKey: "alimentacion" },
      { label: "Frecuencia radio", value: "868 MHz", sourceKey: "frecuencia_radio" },
    ]);
    const merged = mergeSupplierSpecs({}, n);
    expect(merged.specifications).toEqual({ Tipo: "Sirene", Alimentacion: "Bateria", "Frecuencia radio": "868 MHz" });
    expect(merged.additionalKeys).toEqual(["Alimentacion", "Frecuencia radio"]);
    const split = splitAdditionalSpecs(merged.specifications, merged.additionalKeys);
    expect(split.main).toEqual({ Tipo: "Sirene" });
    expect(split.additional).toEqual({ Alimentacion: "Bateria", "Frecuencia radio": "868 MHz" });
  });

  it("no formato genérico, gama e uso não são assumidos: ficam como adicionais", () => {
    const n = normalizeSupplierAttributes({ gama: "Base", uso: "Exterior" }, "generic");
    expect(n.specs).toEqual([]);
    expect(n.additional.map((a) => a.label)).toEqual(["Gama", "Uso"]);
    expect(mergeSupplierSpecs({}, n).additionalKeys).toEqual(["Gama", "Uso"]);
  });
});

describe("reimportação do mesmo produto", () => {
  it("é idempotente: não duplica linhas nem muda valores", () => {
    const n = normalizeSupplierAttributes({ ...VISIOTECH_SAMPLE, alimentacion: "Bateria" }, "visiotech");
    const first = mergeSupplierSpecs({}, n);
    const second = mergeSupplierSpecs(first.specifications, n, first.additionalKeys);
    expect(second.specifications).toEqual(first.specifications);
    expect(second.added).toEqual([]);
    expect(second.additionalKeys).toEqual(first.additionalKeys);
  });

  it("não substitui valores preenchidos manualmente e mantém specs manuais extra", () => {
    const manual = { Cor: "Preto mate", Garantia: "3 anos", Tipo: "" };
    const n = normalizeSupplierAttributes(VISIOTECH_SAMPLE, "visiotech");
    const merged = mergeSupplierSpecs(manual, n);
    expect(merged.specifications["Cor"]).toBe("Preto mate");
    expect(merged.specifications["Garantia"]).toBe("3 anos");
    expect(merged.specifications["Tipo"]).toBe("Sirene");
    expect(merged.kept).toContain("Cor");
    expect(merged.filled).toEqual(["Tipo"]);
  });

  it("reconhece as chaves adicionais da importação anterior guardadas na metadata", () => {
    expect(readAdditionalSpecKeys({ additional_spec_keys: ["Alimentacion", 3] })).toEqual(["Alimentacion"]);
    expect(readAdditionalSpecKeys(null)).toEqual([]);
  });
});

describe("fillMissingSpecs", () => {
  it("não substitui valores e não duplica chaves equivalentes", () => {
    expect(fillMissingSpecs({ color: "Branco", Peso: "" }, { Cor: "Preto", weight: "0,3 kg", Novo: "x", Vazio: "" }))
      .toEqual({ color: "Branco", Peso: "0,3 kg", Novo: "x" });
  });
  it("aceita números e ignora objetos", () => {
    expect(fillMissingSpecs({}, { Peso: 2, Outro: { a: 1 } })).toEqual({ Peso: "2" });
  });
});

describe("stock", () => {
  const visiotech = getSupplierMapping("visiotech");
  it("número inteiro explícito é quantidade", () => {
    expect(parseSupplierStock("12", visiotech)).toEqual({ raw: "12", level: null, quantity: 12, unrecognized: false });
  });
  it("«Medium» (feed Visiotech) conta como stock limitado", () => {
    expect(parseSupplierStock("Medium", visiotech)).toEqual({ raw: "Medium", level: "low", quantity: null, unrecognized: false });
  });
  it("texto desconhecido fica por interpretar (não se adivinha)", () => {
    expect(parseSupplierStock("Talvez", visiotech)).toEqual({ raw: "Talvez", level: null, quantity: null, unrecognized: true });
  });
  it("no formato genérico, «High» não é interpretado", () => {
    expect(parseSupplierStock("High", getSupplierMapping("generic"))?.level).toBeNull();
  });
  it("vazio não gera stock", () => {
    expect(parseSupplierStock("", visiotech)).toBeNull();
  });
});

describe("parseAttributesPayload", () => {
  it("aceita objeto ou texto JSON de objeto", () => {
    expect(parseAttributesPayload(VISIOTECH_SAMPLE)).toEqual(VISIOTECH_SAMPLE);
    expect(parseAttributesPayload(JSON.stringify(VISIOTECH_SAMPLE))).toEqual(VISIOTECH_SAMPLE);
  });
  it("devolve null para texto livre, listas ou JSON inválido", () => {
    expect(parseAttributesPayload("Sirene exterior preta")).toBeNull();
    expect(parseAttributesPayload("[1,2]")).toBeNull();
    expect(parseAttributesPayload("{gama: x}")).toBeNull();
  });
});
