import { describe, expect, it } from "vitest";
import {
  buildAssistedText,
  buildProductShareLink,
  buildProductShareMessage,
  formatEuroPt,
  formatProductPrice,
  resolvePrimaryImage,
} from "@/lib/whatsapp/productShareMessage";
import { buildWhatsAppWebUrl } from "@/lib/whatsapp/openWhatsAppChat";

// Valores das fichas (só leitura, 9 dez 2026) e do histórico de preços no dia do envio.
const KEYPAD = { id: "75db66e1-0d71-4eb0-a5f4-4e3983942561", name: "AJ-KEYPAD-W", base_price: 120.98, tax_included: true };
const MOTIONCAM = { id: "c2cfc529-29c0-4b42-ba33-c88c4c8a8ea1", base_price: 163.91, tax_included: true };

describe("preço e IVA", () => {
  it("formata em pt-PT", () => {
    expect(formatEuroPt(69.7)).toBe("69,70 €");
    expect(formatEuroPt(1234.5)).toBe("1.234,50 €");
  });

  it("usa o base_price da ficha sem conversões e respeita tax_included", () => {
    expect(formatProductPrice(KEYPAD.base_price, KEYPAD.tax_included)).toBe("120,98 € (IVA incluído)");
    expect(formatProductPrice(MOTIONCAM.base_price, false)).toBe("163,91 € (+ IVA)");
    expect(formatProductPrice(null, true)).toBeNull();
  });

  it("nunca rotula como «s/ IVA» um preço com IVA incluído", () => {
    const msg = buildProductShareMessage({ productName: KEYPAD.name, price: KEYPAD.base_price, taxIncluded: true });
    expect(msg).toContain("120,98 € (IVA incluído)");
    expect(msg).not.toMatch(/s\/ IVA/);
  });

  it("aplica a mesma regra às recomendações", () => {
    const msg = buildProductShareMessage({
      productName: "X",
      price: 10,
      taxIncluded: false,
      recommendations: [{ name: "Y", price: 5, taxIncluded: true, link: null }],
    });
    expect(msg).toContain("• Y — 5,00 € (IVA incluído)");
  });
});

describe("caracteres", () => {
  it("o texto aberto no WhatsApp preserva acentos e emojis sem «�»", () => {
    const msg = buildAssistedText(
      buildProductShareMessage({ contactName: "Rui Cadete", productName: "Ajax Teclado independente", price: 69.7, taxIncluded: true }),
      "https://x.supabase.co/functions/v1/og-proxy?type=product&slug=a%2Fb",
    );
    expect(msg).not.toContain("�");
    const url = buildWhatsAppWebUrl("+351912345678", msg)!;
    expect(url.startsWith("https://web.whatsapp.com/send?")).toBe(true);
    expect(url).not.toContain("wa.me");
    const roundTrip = new URL(url).searchParams.get("text");
    expect(roundTrip).toBe(msg);
    expect(roundTrip).toContain("Olá Rui 👋");
    expect(roundTrip).toContain("📦 *Ajax Teclado independente*");
    expect(roundTrip).toContain("💶 *69,70 € (IVA incluído)*");
    expect(roundTrip).toContain("🛒 Comprar agora:");
  });
});

describe("imagem e link", () => {
  it("usa a imagem principal da ficha", () => {
    const imgs = ["https://a/1.png", "https://a/2.png"];
    expect(resolvePrimaryImage(imgs, 1)).toBe("https://a/2.png");
    expect(resolvePrimaryImage(imgs, 0)).toBe("https://a/1.png");
    expect(resolvePrimaryImage(imgs, 9)).toBe("https://a/1.png");
    expect(resolvePrimaryImage(["", "https://a/2.png"], 0)).toBe("https://a/2.png");
    expect(resolvePrimaryImage(null, 0)).toBeNull();
  });

  it("o link no texto passa pelo og-proxy (meta tags do produto para o WhatsApp)", () => {
    const link = buildProductShareLink("eumnfkccyvlyoyjchiwe", "ajax-systems", KEYPAD.id);
    expect(link).toBe(
      `https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/og-proxy?type=product&slug=ajax-systems%2F${KEYPAD.id}`,
    );
  });

  it("não duplica o link no envio assistido", () => {
    const link = "https://l";
    const msg = buildProductShareMessage({ productName: "X", productLink: link });
    expect(buildAssistedText(msg, link)).toBe(msg);
    expect(buildAssistedText("Olá", link)).toBe("Olá\n\n🛒 Comprar agora: https://l");
  });
});
