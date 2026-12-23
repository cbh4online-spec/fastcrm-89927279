import { describe, expect, it } from "vitest";
import {
  cleanPackageContents,
  productTabHash,
  readProductTabHash,
  resolveActiveProductTab,
  visibleProductTabs,
} from "./productTabs";
import { resolveProductHighlights } from "./productHighlights";

const all = {
  hasDescription: true,
  hasSpecs: true,
  hasPackageContents: true,
  hasDocuments: true,
};

describe("separadores da ficha", () => {
  it("ordem fixa: Descrição, Especificações, Conteúdo da embalagem, Documentos", () => {
    expect(visibleProductTabs(all)).toEqual([
      "descricao",
      "especificacoes",
      "conteudo",
      "documentos",
    ]);
  });

  it("produto sem documentos e sem conteúdo da embalagem: só Descrição e Especificações", () => {
    expect(
      visibleProductTabs({
        ...all,
        hasPackageContents: false,
        hasDocuments: false,
      }),
    ).toEqual(["descricao", "especificacoes"]);
  });

  it("um separador sem dados não aparece", () => {
    expect(
      visibleProductTabs({
        hasDescription: false,
        hasSpecs: true,
        hasPackageContents: false,
        hasDocuments: false,
      }),
    ).toEqual(["especificacoes"]);
    expect(
      visibleProductTabs({
        hasDescription: false,
        hasSpecs: false,
        hasPackageContents: false,
        hasDocuments: false,
      }),
    ).toEqual([]);
  });

  it("o endereço #tab=… escolhe o separador; valores desconhecidos são ignorados", () => {
    expect(readProductTabHash("#tab=especificacoes")).toBe("especificacoes");
    expect(readProductTabHash("#tab=Documentos")).toBe("documentos");
    expect(readProductTabHash(productTabHash("conteudo"))).toBe("conteudo");
    for (const h of [
      "",
      null,
      "#especificacoes",
      "#tab=",
      "#tab=precos",
      "#para-quem-e",
    ])
      expect(readProductTabHash(h)).toBeNull();
  });

  it("separador pedido sem dados cai no primeiro com dados", () => {
    expect(
      resolveActiveProductTab("documentos", ["descricao", "especificacoes"]),
    ).toBe("descricao");
    expect(
      resolveActiveProductTab("especificacoes", [
        "descricao",
        "especificacoes",
      ]),
    ).toBe("especificacoes");
    expect(resolveActiveProductTab(null, ["especificacoes"])).toBe(
      "especificacoes",
    );
    expect(resolveActiveProductTab("descricao", [])).toBeNull();
  });

  it("conteúdo da embalagem: só textos não vazios", () => {
    expect(cleanPackageContents(["Câmara", " ", null, 3, " Guia "])).toEqual([
      "Câmara",
      "Guia",
    ]);
    expect(cleanPackageContents(null)).toEqual([]);
    expect(cleanPackageContents("Câmara")).toEqual([]);
  });
});

describe("pontos-chave (os mesmos textos de «Sobre este produto»)", () => {
  it("benefícios primeiro, no máximo 5", () => {
    const benefits = ["A", "B", "C", "D", "E", "F"];
    expect(
      resolveProductHighlights({
        benefits,
        shortDescription: "curta",
        specs: { marca: "AJAX" },
      }),
    ).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("completa com especificações-chave já públicas", () => {
    expect(
      resolveProductHighlights({
        benefits: ["A"],
        specs: { marca: "AJAX", cor: "Branco", resolução: "4 MP" },
      }),
    ).toEqual(["A", "Marca: AJAX", "Resolução: 4 MP"]);
  });

  it("sem benefícios nem especificações-chave: a descrição curta; sem nada: lista vazia", () => {
    expect(
      resolveProductHighlights({
        benefits: [],
        shortDescription: "Sirene exterior",
        specs: { cor: "Branco" },
      }),
    ).toEqual(["Sirene exterior"]);
    expect(
      resolveProductHighlights({
        benefits: null,
        shortDescription: null,
        specs: {},
      }),
    ).toEqual([]);
  });
});
