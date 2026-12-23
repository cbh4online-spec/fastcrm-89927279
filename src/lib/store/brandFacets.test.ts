import { describe, expect, it } from "vitest";
import { brandKey, expandBrandVariants, groupBrandFacets } from "./brandFacets";

describe("brandFacets", () => {
  it("junta grafias da mesma marca", () => {
    const rows = [
      ...Array.from({ length: 5 }, () => ({ brand: "Ajax Systems" })),
      { brand: "AJAX" },
      { brand: "Ajax" },
      { brand: "Ajax System" },
      { brand: "HIKVISION" },
      { brand: "Marca Branca" },
      { brand: null },
    ];
    const facets = groupBrandFacets(rows);
    expect(facets).toEqual([
      {
        value: "Ajax Systems",
        count: 8,
        variants: ["Ajax Systems", "AJAX", "Ajax", "Ajax System"],
      },
      { value: "Hikvision", count: 1, variants: ["HIKVISION"] },
    ]);
    expect(expandBrandVariants(["Ajax Systems"], facets)).toEqual([
      "Ajax Systems",
      "AJAX",
      "Ajax",
      "Ajax System",
    ]);
  });

  it("não junta marcas diferentes com o mesmo início", () => {
    expect(brandKey("Anker Solix")).not.toBe(brandKey("Anker"));
    expect(brandKey("Dahua Technology")).toBe(brandKey("Dahua"));
  });
});
