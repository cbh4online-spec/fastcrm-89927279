import { describe, expect, it } from "vitest";
import {
  mergeAttributeFilterModesSave,
  mergeCommunitySave,
  mergeProductPageSave,
  mergeStoreFaviconSave,
  mergeWhatsAppButtonSave,
} from "./useProductPageConfig";
import { DEFAULT_PRODUCT_PAGE_CONFIG } from "@/lib/store/productPageConfig";
import { DEFAULT_COMMUNITY } from "@/lib/store/community";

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
    const button = {
      enabled: true,
      phone: "+351912345678",
      message: "Olá",
      position: "left" as const,
      show_advisor: false,
    };
    const stored = mergeWhatsAppButtonSave({ trust_enabled: false }, button);
    expect(stored).toEqual({ trust_enabled: false, whatsapp_button: button });
    expect(
      mergeProductPageSave(stored, DEFAULT_PRODUCT_PAGE_CONFIG)[
        "whatsapp_button"
      ],
    ).toEqual(button);
  });

  it("a ficha de produto mantém a comunidade, e a comunidade não toca no resto", () => {
    const community = {
      ...DEFAULT_COMMUNITY,
      enabled: true,
      url: "https://t.me/+abc",
    };
    const whatsapp = { enabled: true, phone: "+351912345678" };
    const stored = mergeCommunitySave({ whatsapp_button: whatsapp }, community);
    expect(stored).toEqual({ whatsapp_button: whatsapp, community });
    expect(
      mergeProductPageSave(stored, DEFAULT_PRODUCT_PAGE_CONFIG)["community"],
    ).toEqual(community);
  });

  it("a ficha de produto mantém o ícone da loja, e o ícone não toca no resto", () => {
    const url = "https://exemplo.pt/favicon-1.png";
    const stored = mergeStoreFaviconSave({ trust_enabled: false }, url);
    expect(stored).toEqual({ trust_enabled: false, favicon_url: url });
    expect(
      mergeProductPageSave(stored, DEFAULT_PRODUCT_PAGE_CONFIG)["favicon_url"],
    ).toBe(url);
    expect(mergeStoreFaviconSave(stored, "")["favicon_url"]).toBe("");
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
