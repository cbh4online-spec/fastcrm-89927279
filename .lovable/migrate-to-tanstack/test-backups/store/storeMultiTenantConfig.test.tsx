import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { resolveStoreProducts } from "../../../supabase/functions/_shared/store-pricing";
import {
  evaluateStorePurchase,
  parseStoreAvailabilityDefault,
  storeAvailabilityDisplay,
} from "@/lib/store/storeAvailability";
import {
  exitPopupAppliesTo,
  parseProductPageConfig,
  type ProductPageConfig,
} from "@/lib/store/productPageConfig";
import { StoreExitIntentPopup, exitPopupRecentlyShown, exitPopupStorageKey } from "@/components/store/StoreExitIntentPopup";
import { StoreStockLevel } from "@/components/store/StoreStockLevel";
import { STORE_ADD_TO_CART_LABEL } from "@/lib/store/storeCartLabels";

/**
 * Duas lojas (workspaces) com configurações diferentes. Cada loja tem a sua linha em
 * store_settings (UNIQUE workspace_id); nada pode passar de uma para a outra.
 */
const WS_A = "aaaaaaaa-0000-0000-0000-000000000001"; // loja de móveis por encomenda
const WS_B = "bbbbbbbb-0000-0000-0000-000000000002"; // loja de stock normal

const STORE_SETTINGS: Record<string, { product_page_config: Record<string, unknown> }> = {
  [WS_A]: {
    product_page_config: {
      availability_default: { mode: "made_to_order", lead_time: "6 semanas" },
      bundles_enabled: false,
      exit_popup: { enabled: false },
    },
  },
  [WS_B]: {
    product_page_config: {
      bundles_enabled: true,
      exit_popup: {
        enabled: true,
        trigger: "delay",
        delay_seconds: 5,
        pages: "home_and_products",
        headline: "Bem-vindo",
        message: "Portes grátis esta semana",
        discount_code: "loja b 5",
        frequency_days: 7,
      },
    },
  },
};

const PRODUCTS = [
  // Loja A: sem disponibilidade própria (segue a predefinição) e um que a substitui
  { id: "a1", workspace_id: WS_A, name: "Sofá A", base_price: 500, track_stock: true, stock_quantity: 0, stock_status: "out_of_stock", metadata: {} },
  { id: "a2", workspace_id: WS_A, name: "Cama A", base_price: 300, track_stock: true, stock_quantity: 0, metadata: { store_availability: { mode: "unavailable" } } },
  { id: "a3", workspace_id: WS_A, name: "Puff A", base_price: 50, track_stock: true, stock_quantity: 0, metadata: { store_availability: { mode: "made_to_order", lead_time: "2 semanas" } } },
  // Loja B: mesmos factos de stock, sem predefinição
  { id: "b1", workspace_id: WS_B, name: "Sofá B", base_price: 500, track_stock: true, stock_quantity: 0, stock_status: "out_of_stock", metadata: {} },
  { id: "b2", workspace_id: WS_B, name: "Mesa B", base_price: 90, track_stock: true, stock_quantity: 3, metadata: {} },
];

/** Supabase falso que aplica os filtros .eq(): mostra que cada leitura fica no seu workspace. */
function fakeSupabase() {
  const reads: Array<{ table: string; filters: Record<string, unknown> }> = [];
  const from = (table: string) => {
    const filters: Record<string, unknown> = {};
    reads.push({ table, filters });
    const chain: any = {
      select: () => chain,
      eq: (col: string, val: unknown) => {
        filters[col] = val;
        return chain;
      },
      in: (_col: string, ids: string[]) =>
        Promise.resolve({
          data: PRODUCTS.filter((p) => p.workspace_id === filters.workspace_id && ids.includes(p.id)),
          error: null,
        }),
      maybeSingle: () =>
        Promise.resolve({ data: STORE_SETTINGS[filters.workspace_id as string] ?? null, error: null }),
    };
    return chain;
  };
  return { client: { from }, reads };
}

const config = (ws: string): ProductPageConfig => parseProductPageConfig(STORE_SETTINGS[ws].product_page_config);
const product = (id: string) => PRODUCTS.find((p) => p.id === id)!;

describe("duas lojas com configurações diferentes", () => {
  it("disponibilidade: a predefinição da loja A não afeta a loja B", () => {
    const defA = parseStoreAvailabilityDefault(STORE_SETTINGS[WS_A].product_page_config);
    const defB = parseStoreAvailabilityDefault(STORE_SETTINGS[WS_B].product_page_config);
    expect(defA).toMatchObject({ mode: "made_to_order", leadTime: "6 semanas", leadTimes: { made_to_order: "6 semanas" } });
    expect(defB).toBeNull();

    // Mesmos factos de stock (zero), lojas diferentes
    const a1 = storeAvailabilityDisplay(product("a1"), defA);
    expect(a1.purchasable).toBe(true);
    expect(a1.detail).toBe("Por encomenda — produção e entrega: 6 semanas");
    const b1 = storeAvailabilityDisplay(product("b1"), defB);
    expect(b1.purchasable).toBe(false);
    expect(b1.label).toBe("Esgotado");
  });

  it("a ficha do produto substitui a predefinição da loja", () => {
    const defA = parseStoreAvailabilityDefault(STORE_SETTINGS[WS_A].product_page_config);
    expect(evaluateStorePurchase(product("a2"), 1, defA)).toEqual({ ok: false, reason: "unavailable", available: 0 });
    expect(evaluateStorePurchase(product("a3"), 1, defA)).toMatchObject({ ok: true, madeToOrder: true, leadTime: "2 semanas" });
    // «Por encomenda» na ficha sem prazo próprio herda o prazo da loja
    expect(
      evaluateStorePurchase({ metadata: { store_availability: { mode: "made_to_order" } } }, 1, defA),
    ).toMatchObject({ ok: true, madeToOrder: true, leadTime: "6 semanas" });
  });

  it("checkout no servidor lê a predefinição só da loja da encomenda", async () => {
    const { client, reads } = fakeSupabase();
    const { normalized: a } = await resolveStoreProducts(client, WS_A, [{ productId: "a1", quantity: 2 }]);
    expect(a[0]).toMatchObject({ fulfilment: "made_to_order", lead_time: "6 semanas", quantity: 2 });

    // Loja B: o mesmo produto esgotado é recusado (sem predefinição)
    await expect(resolveStoreProducts(client, WS_B, [{ productId: "b1", quantity: 1 }])).rejects.toThrow(
      '"Sofá B" está esgotado',
    );
    const { normalized: b } = await resolveStoreProducts(client, WS_B, [{ productId: "b2", quantity: 1 }]);
    expect(b[0].fulfilment).toBeUndefined();

    // Um produto da loja A pedido na loja B não é encontrado
    await expect(resolveStoreProducts(client, WS_B, [{ productId: "a1", quantity: 1 }])).rejects.toThrow(
      /Nenhum produto válido|não encontrado/,
    );

    // Todas as leituras de definições foram filtradas pelo workspace da encomenda
    const settingsReads = reads.filter((r) => r.table === "store_settings");
    expect(settingsReads[0].filters.workspace_id).toBe(WS_A);
    expect(settingsReads.length).toBeGreaterThan(1);
    expect(settingsReads.slice(1).every((r) => r.filters.workspace_id === WS_B)).toBe(true);
    // Produtos também: nenhuma leitura sem filtro de workspace
    expect(reads.filter((r) => r.table === "products").every((r) => !!r.filters.workspace_id)).toBe(true);
  });

  it("distintivo da loja usa a predefinição passada pela loja", () => {
    const defA = parseStoreAvailabilityDefault(STORE_SETTINGS[WS_A].product_page_config);
    const { rerender } = render(<StoreStockLevel product={product("a1")} storeDefault={defA} />);
    expect(screen.getByText("Por encomenda")).toBeTruthy();
    rerender(<StoreStockLevel product={product("b1")} storeDefault={null} />);
    expect(screen.getByText("Esgotado")).toBeTruthy();
  });

  it("bundles: desligados numa loja, ligados na outra, sem mexer nos dados", () => {
    const raw = STORE_SETTINGS[WS_A].product_page_config;
    expect(config(WS_A).bundles_enabled).toBe(false);
    expect(config(WS_B).bundles_enabled).toBe(true);
    expect(raw).toHaveProperty("bundles_enabled", false); // só a flag; nenhum pack é apagado
  });

  it("pop-up: cada loja decide se aparece, onde e com que código", () => {
    const a = config(WS_A).exit_popup;
    const b = config(WS_B).exit_popup;
    expect(exitPopupAppliesTo(a, "home")).toBe(false);
    expect(exitPopupAppliesTo(b, "home")).toBe(true);
    expect(exitPopupAppliesTo(b, "product")).toBe(true);
    expect(b).toMatchObject({ trigger: "delay", delay_seconds: 5, discount_code: "LOJAB5", frequency_days: 7 });
    // Sem código fixo na plataforma
    expect(parseProductPageConfig(null).exit_popup.discount_code).toBe("");
    // Ligado mas sem mensagem nem código: não aparece
    expect(exitPopupAppliesTo(parseProductPageConfig({ exit_popup: { enabled: true } }).exit_popup, "home")).toBe(false);
    // Só na página inicial
    const homeOnly = parseProductPageConfig({ exit_popup: { enabled: true, message: "Olá" } }).exit_popup;
    expect(exitPopupAppliesTo(homeOnly, "product")).toBe(false);
  });

  it("texto do botão de compra é o mesmo em todas as lojas", () => {
    expect(STORE_ADD_TO_CART_LABEL).toBe("Adicionar ao carrinho");
  });
});

describe("pop-up promocional no browser", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  it("aparece após o tempo configurado, com o código da loja, e respeita a frequência por loja", () => {
    const b = config(WS_B).exit_popup;
    render(<StoreExitIntentPopup storeKey={WS_B} config={b} />);
    expect(screen.queryByTestId("store-promo-popup")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Bem-vindo")).toBeTruthy();
    expect(screen.getByText("LOJAB5")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull(); // não pede email
    expect(exitPopupRecentlyShown(WS_B, 7)).toBe(true);
    // A outra loja tem a sua própria chave de frequência
    expect(exitPopupRecentlyShown(WS_A, 7)).toBe(false);
    expect(exitPopupStorageKey(WS_A)).not.toBe(exitPopupStorageKey(WS_B));
  });

  it("volta a mostrar depois do número de dias configurado", () => {
    const now = Date.now();
    window.localStorage.setItem(exitPopupStorageKey(WS_B), String(now - 8 * 24 * 60 * 60 * 1000));
    expect(exitPopupRecentlyShown(WS_B, 7, now)).toBe(false);
    expect(exitPopupRecentlyShown(WS_B, 10, now)).toBe(true);
  });

  it("loja com o pop-up desligado não monta nada", () => {
    const { container } = render(<StoreExitIntentPopup storeKey={WS_A} config={config(WS_A).exit_popup} />);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(container.innerHTML).toBe("");
    expect(screen.queryByTestId("store-promo-popup")).toBeNull();
  });
});
