import { describe, expect, it } from "vitest";
import {
  mergeAttributeFilterModesSave,
  mergeProductPageSave,
  mergeWhatsAppButtonSave,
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

  it("a ficha de produto mantém o botão do WhatsApp, e o botão não toca no resto", () => {
    const button = { enabled: true, phone: "+351912345678", message: "Olá", position: "left" as const };
    const stored = mergeWhatsAppButtonSave({ trust_enabled: false }, button);
    expect(stored).toEqual({ trust_enabled: false, whatsapp_button: button });
    expect(mergeProductPageSave(stored, DEFAULT_PRODUCT_PAGE_CONFIG)["whatsapp_button"]).toEqual(button);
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
