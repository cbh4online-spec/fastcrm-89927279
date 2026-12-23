import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { resolveStoreProducts } from "../../../supabase/functions/_shared/store-pricing";
import {
  availabilitySummary,
  evaluateStorePurchase,
  orderLineLeadTimeText,
  parseStoreAvailabilityDefault,
  schemaAvailability,
  storeAvailabilityDisplay,
  withStoreAvailability,
} from "@/lib/store/storeAvailability";
import { parseProductPageConfig } from "@/lib/store/productPageConfig";
import { lineDeliveryDetail } from "@/hooks/useStoreCartOffers";
import { StoreStockLevel } from "@/components/store/StoreStockLevel";

/**
 * Prazos na loja: nunca inventados. Vêm do produto ou da predefinição da loja;
 * sem prazo, «prazo a confirmar». Quatro estados distintos.
 */
const meta = (store_availability: unknown) => ({ metadata: { store_availability } });

describe("prazos de entrega: produto, loja ou «prazo a confirmar»", () => {
  it("produto com prazo próprio mostra esse prazo", () => {
    const d = storeAvailabilityDisplay({ ...meta({ mode: "in_stock", lead_time: "2 a 3 dias úteis" }), track_stock: true, stock_quantity: 8 });
    expect(d).toMatchObject({ level: "in_stock", purchasable: true, leadTime: "2 a 3 dias úteis", leadTimeMissing: false });
    expect(d.detail).toBe("Entrega: 2 a 3 dias úteis");
  });

  it("sem prazo no produto nem na loja: «prazo a confirmar», nunca uma data calculada", () => {
    // Produto antigo sem configuração (caso dos 72 produtos com delivery_estimate não confirmado)
    const legacy = { track_stock: false, stock_quantity: null, delivery_estimate: "24-48h" } as any;
    const d = storeAvailabilityDisplay(legacy, null);
    expect(d.purchasable).toBe(true);
    expect(d.leadTimeMissing).toBe(true);
    expect(d.detail).toBe("Prazo de entrega a confirmar");
    expect(d.detail).not.toMatch(/24-48h|\d{1,2} \w{3}/); // nem o campo não confirmado, nem uma data
    for (const mode of ["quick_delivery", "made_to_order"]) {
      const x = storeAvailabilityDisplay(meta({ mode }), null);
      expect(x.leadTimeMissing).toBe(true);
      expect(x.detail).toMatch(/prazo a confirmar$/);
    }
  });

  it("por encomenda: vende com stock zero, prazo do produto ou da loja", () => {
    const store = parseStoreAvailabilityDefault({ lead_times: { made_to_order: "4 a 6 semanas" } });
    const p = { ...meta({ mode: "made_to_order" }), track_stock: true, stock_quantity: 0 };
    expect(evaluateStorePurchase(p, 3, store)).toEqual({ ok: true, mode: "made_to_order", madeToOrder: true, leadTime: "4 a 6 semanas" });
    expect(storeAvailabilityDisplay(p, store).detail).toBe("Por encomenda — produção e entrega: 4 a 6 semanas");
    const own = { ...meta({ mode: "made_to_order", lead_time: "1 mês" }) };
    expect(storeAvailabilityDisplay(own, store).leadTime).toBe("1 mês");
  });

  it("entrega rápida é um estado próprio, com prazo próprio (não herda o de «Por encomenda»)", () => {
    const store = parseStoreAvailabilityDefault({ lead_times: { made_to_order: "1 mês" } });
    const p = { ...meta({ mode: "quick_delivery" }), track_stock: false };
    const d = storeAvailabilityDisplay(p, store);
    expect(d).toMatchObject({ level: "quick_delivery", label: "Entrega rápida", madeToOrder: false, leadTimeMissing: true });
    expect(d.detail).toBe("Entrega rápida — prazo a confirmar");
    expect(schemaAvailability(d)).toBe("https://schema.org/InStock");

    const withQuick = parseStoreAvailabilityDefault({ lead_times: { made_to_order: "1 mês", quick_delivery: "3 a 5 dias úteis" } });
    expect(storeAvailabilityDisplay(p, withQuick).detail).toBe("Entrega rápida — entrega: 3 a 5 dias úteis");
    // Com controlo de stock e quantidade zero não vende (é pronto a enviar, não por encomenda)
    expect(evaluateStorePurchase({ ...meta({ mode: "quick_delivery" }), track_stock: true, stock_quantity: 0 }, 1, withQuick)).toMatchObject({
      ok: false,
      reason: "out_of_stock",
    });
  });

  it("os quatro estados continuam distintos", () => {
    const labels = ["in_stock", "quick_delivery", "made_to_order", "unavailable"].map(
      (mode) => storeAvailabilityDisplay({ ...meta({ mode }), track_stock: true, stock_quantity: 10 }).label,
    );
    expect(labels).toEqual(["Em stock", "Entrega rápida", "Por encomenda", "Indisponível"]);
  });

  it("«Em stock» sem prazo próprio usa o prazo de entrega do vendedor, se configurado", () => {
    const store = parseStoreAvailabilityDefault(null, 3);
    expect(storeAvailabilityDisplay({ track_stock: false }, store).detail).toBe("Entrega: 3 dias úteis");
    // …mas nunca para «Entrega rápida» ou «Por encomenda»
    expect(storeAvailabilityDisplay(meta({ mode: "quick_delivery" }), store).leadTimeMissing).toBe(true);
    expect(storeAvailabilityDisplay(meta({ mode: "made_to_order" }), store).leadTimeMissing).toBe(true);
  });

  it("a ficha guarda o prazo de qualquer estado que vende", () => {
    expect(withStoreAvailability({}, { mode: "quick_delivery", leadTime: " 48 h " }).store_availability).toEqual({
      mode: "quick_delivery",
      lead_time: "48 h",
    });
    expect(withStoreAvailability({}, { mode: "unavailable", leadTime: "x" }).store_availability).toEqual({ mode: "unavailable" });
  });

  it("configuração da loja: prazos por estado e compatibilidade com o PR 100", () => {
    const cfg = parseProductPageConfig({ availability_default: { mode: "made_to_order", lead_time: "6 semanas" } });
    expect(cfg.availability_default).toEqual({ mode: "made_to_order" });
    expect(cfg.lead_times).toEqual({ made_to_order: "6 semanas" });
    expect(parseProductPageConfig({ lead_times: { quick_delivery: "  2 dias ", bogus: "x" } }).lead_times).toEqual({ quick_delivery: "2 dias" });
  });

  it("carrinho mostra o prazo atual de cada linha e, até carregar, o guardado", () => {
    expect(lineDeliveryDetail({ productId: "p1", availabilityDetail: "Entrega: 2 dias" }, null)).toBe("Entrega: 2 dias");
    expect(lineDeliveryDetail({ productId: "p1", madeToOrderLeadTime: "" }, null)).toBe("Por encomenda — prazo a confirmar");
    expect(lineDeliveryDetail({ productId: "p1" }, { p1: "Entrega rápida — entrega: 3 dias" })).toBe("Entrega rápida — entrega: 3 dias");
    expect(lineDeliveryDetail({ productId: "p1", availabilityDetail: "x" }, {})).toBeNull();
  });

  it("linha de encomenda guardada: texto de prazo para o email e a gestão", () => {
    expect(orderLineLeadTimeText({ fulfilment: "made_to_order", lead_time: "1 mês" })).toBe("Por encomenda — produção e entrega: 1 mês");
    expect(orderLineLeadTimeText({ fulfilment: "quick_delivery", lead_time_missing: true })).toBe("Entrega rápida — prazo a confirmar");
    expect(orderLineLeadTimeText({ lead_time: "2 dias" })).toBe("Entrega: 2 dias");
    expect(orderLineLeadTimeText({})).toBe(""); // encomendas antigas: nada inventado
  });

  it("resumo e distintivo da loja", () => {
    const d = storeAvailabilityDisplay(meta({ mode: "quick_delivery", lead_time: "48 h" }));
    expect(availabilitySummary(d)).toBe("Entrega rápida — entrega: 48 h");
    render(<StoreStockLevel product={meta({ mode: "quick_delivery", lead_time: "48 h" })} />);
    expect(screen.getByText("Entrega rápida")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("title")).toBe("Entrega rápida — entrega: 48 h");
  });
});

/** Duas lojas: a mesma ficha de produto, prazos diferentes conforme a loja. */
const WS_A = "aaaaaaaa-0000-0000-0000-00000000000a";
const WS_B = "bbbbbbbb-0000-0000-0000-00000000000b";
const SETTINGS: Record<string, Record<string, unknown>> = {
  [WS_A]: { product_page_config: { lead_times: { quick_delivery: "24 a 48 h", made_to_order: "1 mês" } }, delivery_business_days: 2 },
  [WS_B]: { product_page_config: {}, delivery_business_days: null },
};
const PRODUCTS = [
  { id: "a-quick", workspace_id: WS_A, name: "Puff A", base_price: 50, track_stock: false, metadata: { store_availability: { mode: "quick_delivery" } } },
  { id: "a-plain", workspace_id: WS_A, name: "Mesa A", base_price: 90, track_stock: false, metadata: {} },
  { id: "b-quick", workspace_id: WS_B, name: "Puff B", base_price: 50, track_stock: false, metadata: { store_availability: { mode: "quick_delivery" } } },
  { id: "b-mto", workspace_id: WS_B, name: "Sofá B", base_price: 500, track_stock: true, stock_quantity: 0, metadata: { store_availability: { mode: "made_to_order" } } },
];

function fakeSupabase() {
  const from = (table: string) => {
    const filters: Record<string, unknown> = {};
    const chain: any = {
      select: () => chain,
      eq: (col: string, val: unknown) => {
        filters[col] = val;
        return chain;
      },
      in: (_c: string, ids: string[]) =>
        Promise.resolve({ data: PRODUCTS.filter((p) => p.workspace_id === filters.workspace_id && ids.includes(p.id)), error: null }),
      maybeSingle: () => Promise.resolve({ data: table === "store_settings" ? SETTINGS[filters.workspace_id as string] ?? null : null, error: null }),
    };
    return chain;
  };
  return { from };
}

describe("isolamento: prazos de duas lojas", () => {
  it("a mesma configuração de produto mostra prazos diferentes em cada loja", () => {
    const a = parseStoreAvailabilityDefault(SETTINGS[WS_A].product_page_config, SETTINGS[WS_A].delivery_business_days);
    const b = parseStoreAvailabilityDefault(SETTINGS[WS_B].product_page_config, SETTINGS[WS_B].delivery_business_days);
    expect(storeAvailabilityDisplay(PRODUCTS[0], a).detail).toBe("Entrega rápida — entrega: 24 a 48 h");
    expect(storeAvailabilityDisplay(PRODUCTS[2], b).detail).toBe("Entrega rápida — prazo a confirmar");
    expect(storeAvailabilityDisplay(PRODUCTS[1], a).detail).toBe("Entrega: 2 dias úteis");
    expect(b).toBeNull();
  });

  it("checkout no servidor grava o prazo da loja da encomenda, ou assinala que falta", async () => {
    const sb = fakeSupabase();
    const { normalized: a } = await resolveStoreProducts(sb, WS_A, [
      { productId: "a-quick", quantity: 1 },
      { productId: "a-plain", quantity: 1 },
    ]);
    expect(a[0]).toMatchObject({ fulfilment: "quick_delivery", lead_time: "24 a 48 h" });
    expect(a[0]).not.toHaveProperty("lead_time_missing");
    expect(a[1]).toMatchObject({ lead_time: "2 dias úteis" });
    expect(a[1]).not.toHaveProperty("fulfilment");

    const { normalized: b } = await resolveStoreProducts(sb, WS_B, [
      { productId: "b-quick", quantity: 1 },
      { productId: "b-mto", quantity: 2 },
    ]);
    expect(b[0]).toMatchObject({ fulfilment: "quick_delivery", lead_time_missing: true });
    expect(b[0]).not.toHaveProperty("lead_time");
    expect(b[1]).toMatchObject({ fulfilment: "made_to_order", lead_time_missing: true, quantity: 2 });

    // Produto de uma loja nunca é resolvido na outra
    await expect(resolveStoreProducts(sb, WS_B, [{ productId: "a-quick", quantity: 1 }])).rejects.toThrow();
  });
});
