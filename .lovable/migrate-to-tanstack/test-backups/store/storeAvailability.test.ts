import { describe, it, expect } from "vitest";
import {
  evaluateStorePurchase,
  madeToOrderDetail,
  parseStoreAvailability,
  schemaAvailability,
  storeAvailabilityDisplay,
  withStoreAvailability,
} from "@/lib/store/storeAvailability";
import { parseProductPageConfig } from "@/lib/store/productPageConfig";
import { lineMadeToOrderLeadTime } from "@/hooks/useStoreCartOffers";

const meta = (store_availability: unknown) => ({ metadata: { store_availability } });

describe("disponibilidade por produto na loja", () => {
  it("produto em stock: vende enquanto houver quantidade disponível (quantidade − reservado)", () => {
    const p = { ...meta({ mode: "in_stock" }), track_stock: true, stock_quantity: 3, stock_reserved: 1 };
    expect(evaluateStorePurchase(p, 2)).toEqual({ ok: true, mode: "in_stock", madeToOrder: false, leadTime: null });
    expect(evaluateStorePurchase(p, 3)).toEqual({ ok: false, reason: "insufficient_stock", available: 2 });
    const d = storeAvailabilityDisplay(p);
    expect(d.label).toBe("Últimas unidades");
    expect(d.purchasable).toBe(true);
    expect(d.showStockUrgency).toBe(true);
  });

  it("«Em stock» com quantidade zero não aparece em stock nem pode ser comprado", () => {
    for (const p of [
      { ...meta({ mode: "in_stock" }), track_stock: true, stock_quantity: 0 },
      { ...meta({ mode: "in_stock" }), track_stock: false, stock_quantity: null },
      { ...meta({ mode: "in_stock" }), track_stock: true, stock_quantity: 2, stock_reserved: 2 },
    ]) {
      expect(evaluateStorePurchase(p, 1)).toEqual({ ok: false, reason: "out_of_stock", available: 0 });
      const d = storeAvailabilityDisplay(p);
      expect(d.label).toBe("Esgotado");
      expect(d.purchasable).toBe(false);
      expect(schemaAvailability(d)).toBe("https://schema.org/OutOfStock");
    }
  });

  it("produto por encomenda com stock zero pode ser comprado e mostra o prazo", () => {
    const p = { ...meta({ mode: "made_to_order", lead_time: "1 mês" }), track_stock: true, stock_quantity: 0, stock_status: "out_of_stock" };
    expect(evaluateStorePurchase(p, 5)).toEqual({ ok: true, mode: "made_to_order", madeToOrder: true, leadTime: "1 mês" });
    const d = storeAvailabilityDisplay(p);
    expect(d.label).toBe("Por encomenda");
    expect(d.detail).toBe("Por encomenda — produção e entrega: 1 mês");
    expect(d.showStockUrgency).toBe(false);
    expect(schemaAvailability(d)).toBe("https://schema.org/MadeToOrder");
    // A regra nunca altera o stock físico do produto
    expect(p.stock_quantity).toBe(0);
  });

  it("produto indisponível não pode ser adicionado ao carrinho, mesmo com stock", () => {
    const p = { store_availability: { mode: "unavailable" }, track_stock: true, stock_quantity: 50 };
    expect(evaluateStorePurchase(p, 1)).toEqual({ ok: false, reason: "unavailable", available: 0 });
    const d = storeAvailabilityDisplay(p);
    expect(d.label).toBe("Indisponível");
    expect(d.purchasable).toBe(false);
    expect(schemaAvailability(d)).toBe("https://schema.org/Discontinued");
  });

  it("prazo de entrega: sem valor fixo na plataforma, configurável por produto", () => {
    expect(parseStoreAvailability({ mode: "made_to_order" })?.leadTime).toBeNull();
    expect(parseStoreAvailability({ mode: "made_to_order", lead_time: "  6 semanas " })?.leadTime).toBe("6 semanas");
    expect(parseStoreAvailability({ mode: "made_to_order", lead_time: "   " })?.leadTime).toBeNull();
    expect(parseStoreAvailability({ mode: "in_stock", lead_time: "6 semanas" })?.leadTime).toBe("6 semanas");
    expect(parseStoreAvailability({ mode: "unavailable", lead_time: "6 semanas" })?.leadTime).toBeNull();
    expect(madeToOrderDetail("6 semanas")).toBe("Por encomenda — produção e entrega: 6 semanas");
    expect(madeToOrderDetail(null)).toBe("Por encomenda — prazo a confirmar");
  });

  it("produtos sem definição mantêm a regra de stock anterior", () => {
    expect(evaluateStorePurchase({ track_stock: false, stock_quantity: 0 }, 3).ok).toBe(true);
    expect(evaluateStorePurchase({ track_stock: true, stock_quantity: null }, 3).ok).toBe(true);
    expect(evaluateStorePurchase({ track_stock: true, stock_quantity: 0 }, 1)).toEqual({ ok: false, reason: "out_of_stock", available: 0 });
    expect(evaluateStorePurchase({ stock_status: "out_of_stock" }, 1).ok).toBe(false);
    expect(parseStoreAvailability({ mode: "qualquer" })).toBeNull();
  });

  it("withStoreAvailability preserva o resto do metadata e permite remover a definição", () => {
    const base = { offer_page: { enabled: true }, store_options: { groups: [] } };
    const set = withStoreAvailability(base, { mode: "made_to_order", leadTime: "" });
    expect(set).toEqual({ ...base, store_availability: { mode: "made_to_order" } });
    expect(withStoreAvailability(base, { mode: "made_to_order", leadTime: " 3 semanas " }).store_availability).toEqual({
      mode: "made_to_order",
      lead_time: "3 semanas",
    });
    expect(withStoreAvailability(set, { mode: "unavailable" }).store_availability).toEqual({ mode: "unavailable" });
    expect(withStoreAvailability(set, null)).toEqual(base);
  });

  it("carrinho usa o prazo atual do produto e, até carregar, o guardado na linha", () => {
    const item = { productId: "p1", madeToOrderLeadTime: "1 mês" };
    expect(lineMadeToOrderLeadTime(item, null)).toBe("1 mês");
    expect(lineMadeToOrderLeadTime(item, { p1: "6 semanas" })).toBe("6 semanas");
    expect(lineMadeToOrderLeadTime(item, {})).toBeNull();
  });

  it("pop-up promocional fica desligado por omissão e lê o campo antigo", () => {
    expect(parseProductPageConfig(null).exit_popup.enabled).toBe(false);
    expect(parseProductPageConfig({ exit_popup_enabled: true }).exit_popup.enabled).toBe(true);
    expect(parseProductPageConfig({ exit_popup_enabled: true, exit_popup: { enabled: false } }).exit_popup.enabled).toBe(false);
  });
});
