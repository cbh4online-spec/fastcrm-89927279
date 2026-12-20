import { describe, expect, it } from "vitest";
import {
  buildAttributeFacets,
  extractProductAttributes,
  attributeSourceKeys,
  countAttributeFacets,
  countFacetValues,
  prepareFacetRows,
  matchesAttributeFilters,
  normalizeMicroSd,
  STORE_ATTRIBUTES,
  normalizeConnectivity,
  normalizeIp,
  normalizeLens,
  normalizeResolution,
  parseSupplierSpecs,
  parseAttributeFilterModes,
  rangeFilterValue,
  parseRangeFilterValue,
  numericInterval,
  formatAttributeRange,
  countInRange,
  type AttributeFilterModes,
} from "./attributeFacets";

/** Todas as características como caixas de seleção (o comportamento anterior às barras). */
const LISTS: AttributeFilterModes = Object.fromEntries(
  STORE_ATTRIBUTES.map((a) => [a.id, "list"]),
);

const visiotech = (o: Record<string, string>) => ({
  specs: JSON.stringify(o).replace(/"/g, '""'),
});

describe("attributeFacets", () => {
  it("lê o JSON specs do fornecedor com aspas duplicadas de CSV", () => {
    expect(parseSupplierSpecs('{""color"":""Branco""}')).toEqual({
      color: "Branco",
    });
    expect(parseSupplierSpecs("2026-10-15 13:52:46")).toBeNull();
  });

  it("normaliza texto livre para valores comparáveis", () => {
    expect(normalizeResolution("4 Megapixel (2560x1440)")).toBe("4 MP");
    expect(normalizeResolution("8 MP (4K)")).toBe("8 MP");
    expect(normalizeResolution("5.14 MP")).toBe("5 MP");
    expect(normalizeLens("2.8 ~ 12 mm Motorizada")).toBe(
      "2.8–12 mm (varifocal)",
    );
    expect(normalizeLens("4.0 mm")).toBe("4 mm");
    expect(normalizeIp("IP67 (Impermeável)")).toBe("IP67");
    expect(normalizeConnectivity("Wi-Fi 2.4GHz / 4G LTE")).toBe("Wi-Fi + 4G");
    expect(normalizeConnectivity("Não dispõe")).toBeNull();
  });

  it("usa primeiro o atributo do fornecedor e depois a chave da ficha", () => {
    const a = extractProductAttributes({
      Cor: "Preta",
      ...visiotech({ color: "Branco" }),
    });
    expect(a.get("cor")?.label).toBe("Branco");
    expect(extractProductAttributes({ Cor: "Preta" }).get("cor")?.label).toBe(
      "Preto",
    );
  });

  it("só mostra características partilhadas por vários produtos", () => {
    const rows = [
      ...Array.from({ length: 4 }, () => ({
        specifications: { Lente: "2.8 mm", Cor: "Branco" },
      })),
      ...Array.from({ length: 3 }, () => ({
        specifications: { Lente: "4 mm", Cor: "Preto" },
      })),
      { specifications: { Alimentação: "12 V" } },
    ];
    const facets = buildAttributeFacets(rows, LISTS);
    expect(facets.map((f) => f.id)).toEqual(["lente", "cor"]);
    expect(facets[0]!.values).toEqual([
      { key: "2.8 mm", label: "2.8 mm", count: 4 },
      { key: "4 mm", label: "4 mm", count: 3 },
    ]);
    expect(facets[0]!.kind).toBe("list");
  });

  it("esconde características com valores todos diferentes", () => {
    const rows = ["a", "b", "c", "d", "e"].map((x) => ({
      specifications: visiotech({ tipo: `Tipo ${x}` }),
    }));
    expect(buildAttributeFacets(rows)).toEqual([]);
  });

  it("filtra: OU dentro da característica, E entre características", () => {
    const spec = { Lente: "2.8 mm", Cor: "Branco" };
    expect(matchesAttributeFilters(spec, { lente: ["2.8 mm", "4 mm"] })).toBe(
      true,
    );
    expect(
      matchesAttributeFilters(spec, { lente: ["2.8 mm"], cor: ["preto"] }),
    ).toBe(false);
    expect(matchesAttributeFilters(null, { lente: ["2.8 mm"] })).toBe(false);
    expect(matchesAttributeFilters(null, {})).toBe(true);
  });

  it("cartão de memória: 1024 GB e 1 TB são o mesmo valor", () => {
    expect(normalizeMicroSd("MicroSD até 1024 GB")).toBe("MicroSD até 1 TB");
    expect(normalizeMicroSd("MicroSD até 1TB (não incluído)")).toBe("MicroSD até 1 TB");
    expect(normalizeMicroSd("MicroSD até 2048GB")).toBe("MicroSD até 2 TB");
    expect(normalizeMicroSd("MicroSD até 512GB (não incluído)")).toBe("MicroSD até 512 GB");
    expect(normalizeMicroSd("MicroSD até 1500 GB")).toBe("MicroSD até 1500 GB");
    const rows = [
      { specifications: { Armazenamento: "MicroSD até 1024 GB" } },
      { specifications: { Armazenamento: "MicroSD até 1 TB" } },
      { specifications: { Armazenamento: "MicroSD até 256 GB" } },
      { specifications: { Armazenamento: "MicroSD até 256GB" } },
    ];
    const facet = buildAttributeFacets(rows).find((f) => f.id === "armazenamento");
    expect(facet?.values.filter((v) => v.label === "MicroSD até 1 TB")).toEqual([
      expect.objectContaining({ count: 2 }),
    ]);
    expect(facet?.values.some((v) => /1024/.test(v.label))).toBe(false);
  });

  it("chaves pedidas ao servidor: «specs:» sem prefixo à parte das chaves de topo, sem repetidos", () => {
    const { keys, specKeys } = attributeSourceKeys();
    expect(keys).toContain("Resolução");
    expect(keys).toContain("Cor");
    expect(specKeys).toContain("resolucion-maxima");
    expect(specKeys).toContain("color");
    expect(keys.some((k) => k.startsWith("specs:"))).toBe(false);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(specKeys).size).toBe(specKeys.length);
    const all = STORE_ATTRIBUTES.flatMap((a) => a.sources);
    expect(keys.length + specKeys.length).toBe(new Set(all).size);
    expect(keys.length).toBeLessThanOrEqual(100);
    expect(specKeys.length).toBeLessThanOrEqual(100);
  });

  it("as linhas reduzidas do servidor dão os mesmos filtros que as especificações completas", () => {
    const full = [
      { specifications: { Cor: "Branco", Peso: "1 kg", specs: visiotech({ "resolucion-maxima": "4 Megapixel", marca: "X", stock: "High" }).specs } },
      { specifications: { Cor: "Preto", specs: visiotech({ "resolucion-maxima": "8 MP", marca: "X" }).specs } },
      { specifications: { Cor: "Branco", specs: visiotech({ "resolucion-maxima": "4 MP" }).specs } },
      { specifications: { Cor: "Preto", specs: visiotech({ "resolucion-maxima": "8 Megapixel" }).specs } },
    ];
    // O que a função devolve: chaves de topo pedidas + specs já lido e reduzido.
    const reduced = [
      { specifications: { Cor: "Branco", specs: { "resolucion-maxima": "4 Megapixel" } } },
      { specifications: { Cor: "Preto", specs: { "resolucion-maxima": "8 MP" } } },
      { specifications: { Cor: "Branco", specs: { "resolucion-maxima": "4 MP" } } },
      { specifications: { Cor: "Preto", specs: { "resolucion-maxima": "8 Megapixel" } } },
    ];
    expect(buildAttributeFacets(reduced)).toEqual(buildAttributeFacets(full));
    expect(buildAttributeFacets(reduced, LISTS)).toEqual(
      buildAttributeFacets(full, LISTS),
    );
    expect(buildAttributeFacets(full).map((f) => f.id)).toEqual(["resolucao", "cor"]);
  });

  describe("contagens dependentes", () => {
    const cam = (res: string, lens: string, brand = "Hikvision", base_price = 100) => ({
      specifications: { Resolução: res, Lente: lens },
      brand,
      base_price,
    });
    const products = [cam("8 MP", "2.8 mm"), cam("8 MP", "4 mm", "Dahua", 300), cam("4 MP", "2.8 mm", "HIKVISION", 50)];
    const rows = prepareFacetRows(products);
    const facets = buildAttributeFacets([...products, ...products], LISTS).map(
      (f) => ({
      ...f,
      values: f.values.map((v) => ({ ...v, count: v.count / 2 })),
    }));
    const byLabel = (list: ReturnType<typeof countAttributeFacets>, id: string) =>
      Object.fromEntries(list.find((f) => f.id === id)!.values.map((v) => [v.label, v.count]));

    it("Resolução = 8 MP: a Lente conta só as de 8 MP e a Resolução mantém as outras resoluções", () => {
      const counted = countAttributeFacets(facets, rows, { attributes: { resolucao: ["8 mp"] } });
      expect(byLabel(counted, "lente")).toEqual({ "2.8 mm": 1, "4 mm": 1 });
      expect(byLabel(counted, "resolucao")).toEqual({ "4 MP": 1, "8 MP": 2 });
    });

    it("sem filtros dá as contagens iniciais e mantém valores e ordem", () => {
      const counted = countAttributeFacets(facets, rows, {});
      expect(counted).toEqual(facets);
    });

    it("valor sem produtos fica com 0 (não desaparece)", () => {
      const counted = countAttributeFacets(facets, rows, { attributes: { resolucao: ["4 mp"] } });
      expect(byLabel(counted, "lente")).toEqual({ "2.8 mm": 1, "4 mm": 0 });
    });

    it("dois filtros: cada um conta com o outro aplicado", () => {
      const counted = countAttributeFacets(facets, rows, {
        attributes: { resolucao: ["8 mp"], lente: ["4 mm"] },
      });
      expect(byLabel(counted, "resolucao")).toEqual({ "4 MP": 0, "8 MP": 1 });
      expect(byLabel(counted, "lente")).toEqual({ "2.8 mm": 1, "4 mm": 1 });
    });

    it("marca e preço restringem as características; características e preço restringem as marcas", () => {
      // grafias da mesma marca contam juntas
      expect(countFacetValues(rows, {}).brands).toEqual(new Map([["hikvision", 2], ["dahua", 1]]));
      const byBrand = countAttributeFacets(facets, rows, { brands: ["Hikvision"] });
      expect(byLabel(byBrand, "resolucao")).toEqual({ "4 MP": 1, "8 MP": 1 });
      expect(byLabel(byBrand, "lente")).toEqual({ "2.8 mm": 2, "4 mm": 0 });
      // a marca escolhida não se restringe a si própria
      expect(countFacetValues(rows, { brands: ["Hikvision"] }).brands).toEqual(
        new Map([["hikvision", 2], ["dahua", 1]]),
      );
      expect(countFacetValues(rows, { attributes: { lente: ["4 mm"] } }).brands).toEqual(new Map([["dahua", 1]]));
      const byPrice = countFacetValues(rows, { minPrice: 60, maxPrice: 300 });
      expect(byPrice.brands).toEqual(new Map([["hikvision", 1], ["dahua", 1]]));
      expect(byPrice.attributes.get("resolucao")).toEqual(new Map([["8 mp", 2]]));
    });

    it("2.400 produtos contam-se em menos de 50 ms", () => {
      const many = prepareFacetRows(
        Array.from({ length: 2400 }, (_, i) =>
          cam(`${(i % 6) + 2} MP`, `${(i % 4) + 2}.8 mm`, `Marca ${i % 20}`, i),
        ),
      );
      const selection = { attributes: { resolucao: ["4 mp", "8 mp"], lente: ["2.8 mm"] }, brands: ["Marca 3"], minPrice: 10 };
      countFacetValues(many, selection); // aquece
      const t = performance.now();
      countFacetValues(many, selection);
      expect(performance.now() - t).toBeLessThan(50);
    });
  });

  describe("barras de intervalo (lente, resolução, alcance)", () => {
    const cam = (
      res: string,
      lens: string,
      ir: string,
      brand = "Hikvision",
      base_price = 100,
    ) => ({
      specifications: {
        Resolução: res,
        Lente: lens,
        "Alcance Infravermelho": ir,
      },
      brand,
      base_price,
    });
    const products = [
      cam("2 MP", "2.8 mm", "20 m"),
      cam("4 MP", "4 mm", "30 m", "Dahua", 200),
      cam("8 MP", "2.8 ~ 12 mm Motorizada", "50 m"),
      cam("4 MP", "6 mm", "30 m", "Dahua", 400),
    ];

    it("por omissão lente, resolução e alcance são barras com os limites da categoria", () => {
      const facets = buildAttributeFacets(products);
      const byId = Object.fromEntries(facets.map((f) => [f.id, f]));
      expect(byId["lente"]).toMatchObject({
        kind: "range",
        values: [],
        range: { min: 2.8, max: 12, unit: "mm", count: 4 },
      });
      expect(byId["resolucao"]).toMatchObject({
        kind: "range",
        range: { min: 2, max: 8, unit: "MP" },
      });
      expect(byId["alcance"]).toMatchObject({
        kind: "range",
        range: { min: 20, max: 50, unit: "m", stops: [20, 30, 50] },
      });
      // a varifocal põe as duas pontas nos pontos da barra
      expect(byId["lente"]!.range!.stops).toEqual([2.8, 4, 6, 12]);
    });

    it("um valor isolado (36 MP) não cria zona vazia: a barra pára só nos valores que existem", () => {
      const res = (r: string) => ({ specifications: { Resolução: r } });
      const facet = buildAttributeFacets([
        ...["2 MP", "4 MP", "4 MP", "8 MP", "16 MP", "36 MP"].map(res),
      ]).find((f) => f.id === "resolucao")!;
      expect(facet.range!.stops).toEqual([2, 4, 8, 16, 36]);
      expect(countInRange(facet.range!.options, { min: 31 })).toBe(1);
      expect(countInRange(facet.range!.options, { min: 4, max: 8 })).toBe(3);
    });

    it("a loja pode escolher caixas ou esconder; barra só onde há número", () => {
      const modes = parseAttributeFilterModes({
        lente: "list",
        alcance: "hidden",
        cor: "range",
        resolucao: "range",
        x: "list",
      });
      // «cor» não tem número; «resolucao: range» é o padrão e não se guarda; ids desconhecidos saem
      expect(modes).toEqual({ lente: "list", alcance: "hidden" });
      // repetidos para a Lente em caixas ter valores partilhados
      const facets = buildAttributeFacets([...products, ...products], modes);
      expect(facets.map((f) => [f.id, f.kind])).toEqual([
        ["resolucao", "range"],
        ["lente", "list"],
      ]);
    });

    it("guarda o intervalo como um valor e lê-o de volta", () => {
      expect(rangeFilterValue(2.8, 12)).toBe("range:2.8:12");
      expect(parseRangeFilterValue("range:2.8:12")).toEqual({
        min: 2.8,
        max: 12,
      });
      expect(parseRangeFilterValue(rangeFilterValue(undefined, 30))).toEqual({
        max: 30,
      });
      expect(parseRangeFilterValue("4 mm")).toBeNull();
      expect(numericInterval("2.8–12 mm (varifocal)")).toEqual([2.8, 12]);
      expect(numericInterval("8 mp")).toEqual([8, 8]);
      expect(formatAttributeRange("lente", { min: 2.8, max: 6 })).toBe(
        "2,8 – 6 mm",
      );
      expect(formatAttributeRange("alcance", { min: 30 })).toBe(
        "a partir de 30 m",
      );
    });

    it("filtra por intervalo: a varifocal serve quem pede 4–6 mm", () => {
      const lens = (v: string) => ({ Lente: v });
      const want = { lente: [rangeFilterValue(4, 6)] };
      expect(matchesAttributeFilters(lens("2.8 ~ 12 mm"), want)).toBe(true);
      expect(matchesAttributeFilters(lens("4 mm"), want)).toBe(true);
      expect(matchesAttributeFilters(lens("2.8 mm"), want)).toBe(false);
      expect(matchesAttributeFilters({}, want)).toBe(false);
      expect(
        matchesAttributeFilters(
          { "Alcance Infravermelho": "50m" },
          { alcance: [rangeFilterValue(30, undefined)] },
        ),
      ).toBe(true);
    });

    it("contagens: a barra restringe os outros filtros e conta os produtos dentro do intervalo", () => {
      const twice = [...products, ...products];
      const rows = prepareFacetRows(twice);
      const facets = buildAttributeFacets(twice, { lente: "list" });
      const selection = { attributes: { resolucao: [rangeFilterValue(4, 8)] } };
      const counted = countAttributeFacets(facets, rows, selection);
      const res = counted.find((f) => f.id === "resolucao")!;
      expect(res.range).toMatchObject({ min: 2, max: 8, count: 6 });
      const lente = Object.fromEntries(
        counted
          .find((f) => f.id === "lente")!
          .values.map((v) => [v.label, v.count]),
      );
      expect(lente).toEqual({
        "2.8 mm": 0,
        "2.8–12 mm (varifocal)": 2,
        "4 mm": 2,
        "6 mm": 2,
      });
      // com marca escolhida, a barra conta só essa marca
      const byBrand = countAttributeFacets(facets, rows, { brands: ["Dahua"] });
      expect(byBrand.find((f) => f.id === "alcance")!.range!.count).toBe(4);
      // contagem ao vivo: a própria barra não se restringe; as outras sim (só 4–8 MP)
      const alcance = counted.find((f) => f.id === "alcance")!.range!;
      expect(countInRange(alcance.options, {})).toBe(6);
      expect(countInRange(alcance.options, { min: 40 })).toBe(2);
      expect(countInRange(res.range!.options, {})).toBe(8);
    });
  });
});
