import { describe, it, expect, vi, beforeEach } from "vitest";

const rpc = vi.fn(() => Promise.resolve({ error: null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: (...a: any[]) => (rpc as any)(...a) } }));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/storeTracking", () => ({ trackStoreEvent: vi.fn() }));
vi.mock("@/lib/ecommerceTracking", () => ({ trackAddToCart: vi.fn() }));
vi.mock("@/lib/sentry", () => ({ Sentry: { captureException: vi.fn() } }));

import { getStoreCartStore, lineIdOf } from "@/stores/useStoreCartStore";

const base = { productId: "p1", name: "Cama Alba", price: 359.99, currency: "EUR" };
const size = (value: string) => [{ kind: "size" as const, label: "Tamanho", value }];

describe("carrinho da loja com escolhas", () => {
  let n = 0;
  let store: ReturnType<typeof getStoreCartStore>;
  beforeEach(() => {
    localStorage.clear();
    store = getStoreCartStore(`teste-${++n}`);
  });

  it("separa linhas por escolha e junta quando a escolha é igual", () => {
    store.getState().addItem({ ...base, options: size("160x200") }, 1);
    store.getState().addItem({ ...base, options: size("140x190") }, 1);
    store.getState().addItem({ ...base, options: size("160x200") }, 2);
    const items = store.getState().items;
    expect(items).toHaveLength(2);
    expect(items.find((i) => i.options?.[0].value === "160x200")?.quantity).toBe(3);
    expect(store.getState().totalItems).toBe(4);
  });

  it("altera e retira só a linha indicada", () => {
    store.getState().addItem({ ...base, options: size("160x200") }, 1);
    store.getState().addItem({ ...base, options: size("140x190") }, 1);
    const [a, b] = store.getState().items;
    store.getState().updateQuantity(lineIdOf(a), 5);
    expect(store.getState().items.find((i) => lineIdOf(i) === lineIdOf(a))?.quantity).toBe(5);
    store.getState().removeItem(lineIdOf(b));
    expect(store.getState().items).toHaveLength(1);
    expect(store.getState().items[0].options?.[0].value).toBe("160x200");
  });

  it("linhas antigas (sem lineId nem escolhas) continuam a funcionar pelo productId", () => {
    store.setState({ items: [{ ...base, quantity: 1 }] });
    expect(lineIdOf(store.getState().items[0])).toBe("p1");
    store.getState().addItem(base, 1);
    expect(store.getState().items).toHaveLength(1);
    expect(store.getState().items[0].quantity).toBe(2);
    store.getState().removeItem("p1");
    expect(store.getState().items).toHaveLength(0);
  });
});
