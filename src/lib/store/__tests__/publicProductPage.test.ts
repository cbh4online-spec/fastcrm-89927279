import { describe, expect, it } from "vitest";
import { formatStorePrice } from "../formatStorePrice";
import { isNonPhysicalProduct, parseQuoteAboveAmount, requiresQuote } from "../purchaseRules";
import { storeProductPageDescription, storeProductPageTitle } from "../storeSeoTitle";

const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");

describe("preço na loja", () => {
  it("usa o formato português", () => {
    expect(plain(formatStorePrice(345))).toBe("345,00 €");
    expect(plain(formatStorePrice(1244758.3))).toBe("1 244 758,30 €");
    expect(plain(formatStorePrice(1234.5))).toBe("1 234,50 €");
  });
});

describe("título SEO da ficha", () => {
  it("usa o título SEO e acrescenta a loja quando cabe em 60 caracteres", () => {
    expect(storeProductPageTitle("Câmara X", "Câmara IP 5MP Bullet", "Vigia Total")).toBe("Câmara IP 5MP Bullet | Vigia Total");
  });
  it("não repete o nome da loja", () => {
    expect(storeProductPageTitle("Câmara X", "Câmara IP 5MP | Vigia Total", "Vigia Total")).toBe("Câmara IP 5MP | Vigia Total");
  });
  it("não acrescenta a loja quando passa os 60 caracteres", () => {
    const seo = "Câmara IP X-Security 5MP TIOC Bullet com Áudio e Alarme";
    expect(storeProductPageTitle("Câmara X", seo, "Vigia Total")).toBe(seo);
  });
  it("sem título SEO usa «Nome | Loja»", () => {
    expect(storeProductPageTitle("Câmara X", "  ", "Vigia Total")).toBe("Câmara X | Vigia Total");
  });
  it("a descrição SEO tem prioridade", () => {
    expect(storeProductPageDescription("SEO", "curta")).toBe("SEO");
    expect(storeProductPageDescription(null, "", "curta")).toBe("curta");
  });
});

describe("regras de compra", () => {
  it("licenças e digitais não têm entrega física", () => {
    expect(isNonPhysicalProduct("digital")).toBe(true);
    expect(isNonPhysicalProduct("Licença")).toBe(true);
    expect(isNonPhysicalProduct("physical")).toBe(false);
    expect(isNonPhysicalProduct(null)).toBe(false);
  });
  it("pede proposta a partir do valor da loja", () => {
    expect(requiresQuote(5000, 5000)).toBe(true);
    expect(requiresQuote(4999.99, 5000)).toBe(false);
    expect(requiresQuote(1244758.3, null)).toBe(false);
    expect(parseQuoteAboveAmount("5000")).toBe(5000);
    expect(parseQuoteAboveAmount(0)).toBeNull();
    expect(parseQuoteAboveAmount("")).toBeNull();
  });
});
