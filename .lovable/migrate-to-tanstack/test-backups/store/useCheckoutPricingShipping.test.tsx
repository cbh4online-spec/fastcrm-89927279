import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";

const invoke = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { useCheckoutPricing } from "@/components/store/checkout/useCheckoutPricing";
import type { CartItem } from "@/contexts/StoreCartContext";

const items = [
  { productId: "p1", quantity: 2, name: "Hub", price: 30, currency: "EUR" },
  { productId: "p2", quantity: 1, name: "Sirene", price: 40, currency: "EUR" },
] as unknown as CartItem[];

describe("useCheckoutPricing — portes", () => {
  beforeEach(() => invoke.mockReset());

  it("pede a cotação com as quantidades e o país e escolhe o destino PT quando servido", async () => {
    invoke.mockImplementation(async (_n: string, opts?: { body?: { country?: string } }) => ({
      data: opts?.body?.country
        ? { success: true, requiresShipping: true, totalWeightKg: 1.2, country: "PT", servedCountries: ["ES", "PT"], messages: [],
            options: [{ id: "m1", name: "Standard", price: 4.5, estimate: null, zoneName: "PT", freeShippingApplied: false }] }
        : { success: true, requiresShipping: true, totalWeightKg: 1.2, country: null, servedCountries: ["ES", "PT"],
            options: [], messages: ["Escolha o país de entrega para calcular os portes."] },
      error: null,
    }));
    const { result } = renderHook(() =>
      useCheckoutPricing({ items, subtotal: 100, wsId: "ws", wsSlug: "loja", customerEmail: "" }),
    );
    await waitFor(() => expect(result.current.selectedShippingId).toBe("m1"));
    expect(result.current.shippingCountry).toBe("PT");
    expect(result.current.effectiveShippingCost).toBe(4.5);
    expect(result.current.finalTotal).toBe(104.5);
    const lastBody = invoke.mock.calls.at(-1)![1].body;
    expect(invoke.mock.calls.at(-1)![0]).toBe("store-shipping-quote");
    expect(lastBody).toMatchObject({ workspaceId: "ws", country: "PT", subtotalAfterDiscount: 100,
      items: [{ productId: "p1", quantity: 2 }, { productId: "p2", quantity: 1 }] });
  });

  it("sem tarifa mostra o que falta e não cobra portes", async () => {
    invoke.mockResolvedValue({
      data: { success: true, requiresShipping: true, totalWeightKg: null, country: "PT", servedCountries: ["PT"], options: [],
        messages: ["Não é possível calcular os portes: falta o peso de «Sirene». Contacte-nos para combinar o envio."] },
      error: null,
    });
    const { result } = renderHook(() =>
      useCheckoutPricing({ items, subtotal: 100, wsId: "ws", wsSlug: "loja", customerEmail: "" }),
    );
    await waitFor(() => expect(result.current.shippingMessages[0]).toContain("«Sirene»"));
    expect(result.current.selectedShippingOption).toBeUndefined();
    expect(result.current.effectiveShippingCost).toBe(0);
    act(() => result.current.setShippingCountry("ES"));
    await waitFor(() => expect(invoke.mock.calls.at(-1)![1].body.country).toBe("ES"));
  });
});
