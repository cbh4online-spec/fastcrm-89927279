import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Sem rede: checkout e estado do pagamento Ifthenpay simulados; nenhuma chamada real.
let orderStatus = "awaiting_payment";
const invoke = vi.fn(async (name: string, _options?: { body: Record<string, unknown> }) => {
  if (name === "store-capture-lead") return { data: { contactId: null }, error: null };
  if (name === "store-ifthenpay-status") {
    return { data: { orderStatus, payment: { method: "multibanco", status: orderStatus === "paid" ? "paid" : "pending", amount: 103.9 } }, error: null };
  }
  return {
    data: {
      ifthenpay: true, orderId: "o-1", orderNumber: "LJ-0001", statusToken: "t-1",
      payment: { method: "multibanco", status: "pending", amount: 103.9, entity: "11604", reference: "123456789", expires_at: "2026-12-17T22:59:59Z" },
    },
    error: null,
  };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: (...a: unknown[]) => (invoke as (...x: unknown[]) => unknown)(...a) } } }));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/ecommerceTracking", () => ({ trackBeginCheckout: vi.fn() }));
vi.mock("@/lib/ai-commerce/tracking", () => ({ trackCommerceEvent: vi.fn() }));
vi.mock("@/lib/sentry", () => ({ Sentry: { captureException: vi.fn() } }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/store/StoreHeader", () => ({ StoreHeader: () => null }));
vi.mock("@/components/checkout/TrustBadges", () => ({ TrustBadges: () => null }));
vi.mock("@/components/store/StoreCartComplements", () => ({ StoreCartComplements: () => null }));
vi.mock("@/components/store/StoreCartStockGuard", () => ({ StoreCartStockGuard: () => null }));
vi.mock("@/components/store/checkout/CheckoutSummaryCard", () => ({ CheckoutSummaryCard: () => null }));
vi.mock("@/hooks/useResolveStoreWorkspace", () => ({ useResolveStoreWorkspace: () => ({ workspaceId: "ws-1", slug: "ajax" }) }));
vi.mock("@/hooks/useStoreSettings", () => ({
  usePublicStoreSettings: () => ({ data: { store_name: "Ajax", payment_methods: {
    stripe_card: true,
    mbway: { enabled: false, provider: "ifthenpay" },
    multibanco: { enabled: true, provider: "ifthenpay" },
  } } }),
}));
vi.mock("@/contexts/StoreCartContext", () => ({
  useStoreCart: () => ({ items: [{ productId: "p1", quantity: 1, name: "Hub", price: 100, currency: "EUR" }], subtotal: 100, clearCart: vi.fn() }),
}));
vi.mock("@/hooks/useStoreCartOffers", () => ({
  useStoreCartOffers: () => ({ complements: [], unavailable: [], isChecking: false, isError: false, data: { unavailable: [], complements: [] }, refetch: async () => ({ isError: false, data: { unavailable: [] } }) }),
}));
const ctt = { id: "ctt", name: "CTT", price: 3.9, estimate: "2-3 dias", zoneName: "Portugal", freeShippingApplied: false };
vi.mock("@/components/store/checkout/useCheckoutPricing", () => ({
  useCheckoutPricing: () => ({
    totalWeight: 1, shippingLoading: false, shippingError: false, shippingMessages: [], requiresShipping: true,
    shippingOptions: [ctt], selectedShippingId: "ctt", setSelectedShippingId: vi.fn(), selectedShippingOption: ctt,
    shippingAddress: { line1: "Rua Augusta 1", line2: "", city: "Lisboa" }, shippingPostalCode: "1100-048", updateShippingAddress: vi.fn(),
    shippingCountry: "PT", servedCountries: ["PT"], setShippingCountry: vi.fn(),
    effectiveShippingCost: 3.9, finalTotal: 103.9, appliedCoupon: null, appliedGiftCard: null,
  }),
}));

(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
import StoreCheckoutPage from "@/pages/store/StoreCheckoutPage";
import { formatMbReference, ifthenpayPhase } from "@/components/store/checkout/CheckoutIfthenpayPayment";

const checkoutCalls = () => invoke.mock.calls.filter((c) => c[0] === "create-store-checkout");

async function goToPaymentStep() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <HelmetProvider>
        <MemoryRouter initialEntries={["/store/ajax/checkout"]}>
          <Routes><Route path="/store/:workspaceSlug/checkout" element={<StoreCheckoutPage />} /></Routes>
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText(/nome/i), { target: { value: "Teste Cliente" } });
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "teste@example.com" } });
  fireEvent.change(screen.getByLabelText(/telefone|telemóvel/i), { target: { value: "912345678" } });
  fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
  return screen.findByRole("checkbox", { name: /li e aceito/i });
}

describe("Checkout da loja — Multibanco pela Ifthenpay", () => {
  beforeEach(() => {
    invoke.mockClear();
    orderStatus = "awaiting_payment";
  });

  it("método desligado no formato novo não aparece; Multibanco mostra entidade, referência, valor e validade", async () => {
    await goToPaymentStep();
    expect(screen.queryByText(/^MB Way$/i)).toBeNull();
    fireEvent.click(screen.getByText(/^Multibanco$/i));
    fireEvent.click(screen.getByText(/li e aceito os/i));
    fireEvent.click(screen.getByRole("button", { name: /pagar com multibanco/i }));
    expect(await screen.findByText("A aguardar pagamento")).toBeTruthy();
    expect(screen.getByTestId("mb-entity").textContent).toBe("11604");
    expect(screen.getByTestId("mb-reference").textContent).toBe("123 456 789");
    expect(screen.getByText(/Pague até/)).toBeTruthy();
    // O browser só manda o método: o valor e o fornecedor são decididos no servidor.
    const body = (checkoutCalls()[0][1] as { body: Record<string, unknown> }).body;
    expect(body.paymentMethod).toBe("multibanco");
    expect(body).not.toHaveProperty("provider");
    // A página pede o estado com o token devolvido pelo servidor.
    await waitFor(() =>
      expect(invoke).toHaveBeenCalledWith("store-ifthenpay-status", { body: { orderId: "o-1", token: "t-1" } }),
    );
  });

  it("quando o servidor confirma o pagamento, mostra «Pagamento recebido»", async () => {
    orderStatus = "paid";
    await goToPaymentStep();
    fireEvent.click(screen.getByText(/^Multibanco$/i));
    fireEvent.click(screen.getByText(/li e aceito os/i));
    fireEvent.click(screen.getByRole("button", { name: /pagar com multibanco/i }));
    expect(await screen.findByText("Pagamento recebido")).toBeTruthy();
  });
});

describe("regras de apresentação", () => {
  it("fase vem só do estado do servidor", () => {
    expect(ifthenpayPhase("awaiting_payment", "pending")).toBe("awaiting");
    expect(ifthenpayPhase("paid", "pending")).toBe("paid");
    expect(ifthenpayPhase("expired", "expired")).toBe("expired");
    expect(ifthenpayPhase("failed", undefined)).toBe("failed");
  });
  it("referência agrupada em 3 dígitos", () => {
    expect(formatMbReference("123456789")).toBe("123 456 789");
    expect(formatMbReference(null)).toBe("");
  });
});
