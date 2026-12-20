import { describe, expect, it } from "vitest";
import {
  buildAttributeFacets,
  extractProductAttributes,
  matchesAttributeFilters,
  normalizeConnectivity,
  normalizeIp,
  normalizeLens,
  normalizeResolution,
  parseSupplierSpecs,
} from "./attributeFacets";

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
    const facets = buildAttributeFacets(rows);
    expect(facets.map((f) => f.id)).toEqual(["lente", "cor"]);
    expect(facets[0]!.values).toEqual([
      { key: "2.8 mm", label: "2.8 mm", count: 4 },
      { key: "4 mm", label: "4 mm", count: 3 },
    ]);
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
});
