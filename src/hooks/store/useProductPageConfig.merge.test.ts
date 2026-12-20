import { describe, expect, it } from "vitest";
import {
  mergeAttributeFilterModesSave,
  mergeProductPageSave,
} from "./useProductPageConfig";
import { DEFAULT_PRODUCT_PAGE_CONFIG } from "@/lib/store/productPageConfig";

describe("guardar definições da loja sem pisar outros separadores", () => {
  it("a ficha de produto mantém o tipo dos filtros e o tema guardados", () => {
    const stored = {
      attribute_filter_modes: { lente: "list" },
      store_theme: { mode: "dark" },
      other: 1,
    };
    const merged = mergeProductPageSave(stored, {
      ...DEFAULT_PRODUCT_PAGE_CONFIG,
      attribute_filter_modes: { alcance: "hidden" },
    });
    expect(merged["attribute_filter_modes"]).toEqual({ lente: "list" });
    expect(merged["store_theme"]).toEqual({ mode: "dark" });
    expect(merged["other"]).toBe(1);
    expect(
      "attribute_filter_modes" in
        mergeProductPageSave({}, DEFAULT_PRODUCT_PAGE_CONFIG),
    ).toBe(false);
  });

  it("o separador Filtros guarda só o que difere do padrão e não toca no resto", () => {
    const merged = mergeAttributeFilterModesSave(
      { trust_enabled: false },
      { lente: "list", resolucao: "range", cor: "range", alcance: "hidden" },
    );
    expect(merged).toEqual({
      trust_enabled: false,
      attribute_filter_modes: { lente: "list", alcance: "hidden" },
    });
  });
});
