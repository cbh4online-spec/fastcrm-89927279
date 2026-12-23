import { describe, expect, it } from "vitest";
import { buildEditParityPatch, nameIsSku, needsCodeSearch } from "./editParityPatch";

describe("buildEditParityPatch", () => {
  it("troca o nome só quando é o SKU e preenche o que está vazio", () => {
    const patch = buildEditParityPatch(
      { name: "XS-DVR7244-A", sku: "XS-DVR7244-A", short_description: "", category: null, specifications: null },
      { found: true, technicalName: "Gravador de vídeo 5 em 1", description: "4 canais BNC e 2 IP", category: "Gravadores", specifications: { Canais: "4", Vazio: "" } },
      { brand: "X-Security", manufacturer: "", model: "DVR7244", warranty_months: 36, warranty_type: "", specifications: { Canais: "8", Peso: "850 g" } },
    );
    expect(patch).toEqual({
      name: "Gravador de vídeo 5 em 1",
      short_description: "4 canais BNC e 2 IP",
      category: "Gravadores",
      brand: "X-Security",
      model: "DVR7244",
      warranty_months: 36,
      specifications: { Canais: "4", Peso: "850 g" },
    });
  });

  it("não mexe em campos já preenchidos nem aceita um nome que seja o SKU", () => {
    const patch = buildEditParityPatch(
      { name: "Teclado do Jorge", sku: "AJ-KP", short_description: "Já tem", category: "Teclados", brand: "Ajax", specifications: { Cor: "Branco" } },
      { found: true, technicalName: "Outro nome", description: "Outra", category: "Outra", specifications: { Cor: "Preto" } },
      { brand: "Outra marca", specifications: { Cor: "Azul" } },
    );
    expect(patch).toEqual({});
    expect(buildEditParityPatch({ name: "AJ-KP", sku: "AJ-KP" }, { found: true, name: "aj kp" }, null)).toEqual({});
  });

  it("ignora a pesquisa quando nada foi encontrado", () => {
    expect(buildEditParityPatch({ name: "A-1", sku: "A-1" }, { found: false, name: "Inventado" }, null)).toEqual({});
  });

  it("sabe quando a pesquisa pelo código é precisa", () => {
    expect(nameIsSku({ name: " xs-dvr7244-a ", sku: "XS-DVR7244-A" })).toBe(true);
    expect(needsCodeSearch({ name: "Nome", sku: "A-1", short_description: "x", specifications: { a: "b" } })).toBe(false);
    expect(needsCodeSearch({ name: "Nome", sku: "A-1", short_description: "", specifications: { a: "b" } })).toBe(true);
    expect(needsCodeSearch({ name: "Nome", sku: "", short_description: "" })).toBe(false);
  });
});
