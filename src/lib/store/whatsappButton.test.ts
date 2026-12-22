import { describe, expect, it } from "vitest";
import {
  DEFAULT_WHATSAPP_BUTTON,
  parseWhatsAppButtonConfig,
  whatsAppButtonUrl,
} from "./whatsappButton";

const on = parseWhatsAppButtonConfig({
  enabled: true,
  phone: "+351 912 345 678",
  message: "Olá & bom dia",
});

describe("botão do WhatsApp da loja", () => {
  it("vem desligado e não aparece sem número válido", () => {
    expect(parseWhatsAppButtonConfig(undefined)).toEqual(
      DEFAULT_WHATSAPP_BUTTON,
    );
    expect(whatsAppButtonUrl(DEFAULT_WHATSAPP_BUTTON)).toBeNull();
    expect(
      whatsAppButtonUrl(
        parseWhatsAppButtonConfig({ enabled: true, phone: "123" }),
      ),
    ).toBeNull();
    expect(whatsAppButtonUrl({ ...on, enabled: false })).toBeNull();
  });

  it("abre a conversa com a mensagem da loja", () => {
    expect(whatsAppButtonUrl(on)).toBe(
      `https://wa.me/351912345678?text=${encodeURIComponent("Olá & bom dia")}`,
    );
    expect(whatsAppButtonUrl({ ...on, message: "" })).toBe(
      "https://wa.me/351912345678",
    );
  });

  it("na ficha junta o produto, a referência e o endereço", () => {
    const url = whatsAppButtonUrl(
      on,
      { name: "Hub 2", sku: "AJ-HUB2-B" },
      "https://loja.pt/p/hub-2",
    );
    expect(new URL(url!).searchParams.get("text")).toBe(
      "Olá & bom dia\n\nProduto: Hub 2 (ref. AJ-HUB2-B)\nhttps://loja.pt/p/hub-2",
    );
  });
});
