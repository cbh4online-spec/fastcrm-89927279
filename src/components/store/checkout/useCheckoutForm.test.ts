import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const trackBeginCheckout = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ecommerceTracking", () => ({
  trackBeginCheckout,
  trackAddToCart: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { useCheckoutForm } from "./useCheckoutForm";

const line = {
  productId: "p1",
  name: "Hub 2",
  price: 100,
  quantity: 2,
  currency: "EUR",
  sku: "VAR-1",
  catalogSku: "AJ-HUB2",
};

describe("início do checkout", () => {
  beforeEach(() => trackBeginCheckout.mockClear());

  it("é medido uma só vez, quando o carrinho e a loja estão prontos", () => {
    const { rerender } = renderHook((p) => useCheckoutForm(p as never), {
      initialProps: {
        wsId: "",
        wsSlug: "ajax",
        items: [] as unknown[],
        subtotal: 0,
      },
    });
    expect(trackBeginCheckout).not.toHaveBeenCalled();
    rerender({ wsId: "ws", wsSlug: "ajax", items: [line], subtotal: 200 });
    rerender({
      wsId: "ws",
      wsSlug: "ajax",
      items: [{ ...line, quantity: 3 }],
      subtotal: 300,
    });
    expect(trackBeginCheckout).toHaveBeenCalledTimes(1);
    expect(trackBeginCheckout.mock.calls[0]![0][0]).toMatchObject({
      sku: "AJ-HUB2",
      quantity: 2,
    });
    expect(trackBeginCheckout.mock.calls[0]![1]).toBe(200);
  });
});
