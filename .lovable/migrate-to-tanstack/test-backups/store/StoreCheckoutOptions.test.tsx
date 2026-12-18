import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

// Sem rede: o checkout é simulado; verifica só o que é enviado ao servidor.
const invoke = vi.fn(async (name: string) => {
  if (name === "store-capture-lead") return { data: { contactId: null }, error: null };
  return { data: { error: "mock_stop" }, error: null };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: (...a: any[]) => (invoke as any)(...a) } } }));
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
vi.mock("@/hooks/useResolveStoreWorkspace", () => ({ useResolveStoreWorkspace: () => ({ workspaceId: "ws-1", slug: "moveis" }) }));
vi.mock("@/hooks/useStoreSettings", () => ({
  usePublicStoreSettings: () => ({ data: { store_name: "Móveis", payment_methods: { stripe_card: true } } }),
}));
vi.mock("@/contexts/StoreCartContext", () => ({
  useStoreCart: () => ({
    items: [
      {
        productId: "p1",
        quantity: 1,
        name: "Cama Alba",
        price: 359.99,
        currency: "EUR",
        options: [{ kind: "size", label: "Tamanho", value: "160x200" }],
      },
      {
        productId: "p2",
        quantity: 1,
        name: "Sofá Teste",
        price: 449.99,
        currency: "EUR",
        options: [{ kind: "color", label: "Cor da estrutura", value: "Cinza", group: "cor-estrutura", price_delta: 50 }],
      },
    ],
    subtotal: 809.98,
    clearCart: vi.fn(),
    removeItem: vi.fn(),
  }),
}));
vi.mock("@/hooks/useStoreCartOffers", () => ({
  useStoreCartOffers: () => ({
    complements: [], unavailable: [], optionIssues: [], isChecking: false, isError: false,
    refetch: async () => ({ isError: false, data: { unavailable: [], complements: [], optionIssues: [] } }),
  }),
}));
const ctt = { id: "ctt", name: "CTT", price: 3.9, estimate: "2-3 dias", zoneName: "Portugal", freeShippingApplied: false };
vi.mock("@/components/store/checkout/useCheckoutPricing", () => ({
  useCheckoutPricing: () => ({
    totalWeight: 1, shippingLoading: false, shippingError: false, shippingMessages: [], requiresShipping: true,
    shippingOptions: [ctt], selectedShippingId: "ctt", setSelectedShippingId: vi.fn(), selectedShippingOption: ctt,
    shippingAddress: { line1: "Rua Augusta 1", line2: "", city: "Lisboa" }, shippingPostalCode: "1100-048", updateShippingAddress: vi.fn(),
    shippingCountry: "PT", servedCountries: ["PT"], setShippingCountry: vi.fn(),
    effectiveShippingCost: 3.9, finalTotal: 363.89, appliedCoupon: null, appliedGiftCard: null,
  }),
}));

(globalThis as any).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
import StoreCheckoutPage from "@/pages/store/StoreCheckoutPage";

describe("checkout envia as escolhas do produto", () => {
  it("cada linha leva as opções (tipo + valor) para o servidor validar e guardar", async () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/store/moveis/checkout"]}>
          <Routes><Route path="/store/:workspaceSlug/checkout" element={<StoreCheckoutPage />} /></Routes>
        </MemoryRouter>
      </HelmetProvider>,
    );
    fireEvent.change(screen.getByLabelText(/nome/i), { target: { value: "Teste Cliente" } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "teste@example.com" } });
    fireEvent.change(screen.getByLabelText(/telefone|telemóvel/i), { target: { value: "912345678" } });
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    await screen.findByRole("checkbox", { name: /li e aceito/i });
    fireEvent.click(screen.getByText(/li e aceito os/i));
    fireEvent.click(screen.getByRole("button", { name: /pagar com cartão/i }));
    await waitFor(() => expect(invoke.mock.calls.some((c) => c[0] === "create-store-checkout")).toBe(true));
    const body = (invoke.mock.calls.find((c) => c[0] === "create-store-checkout") as any)[1].body;
    // A morada vai da loja para o servidor: o Stripe não a volta a pedir.
    expect(body.shippingAddress).toEqual({ line1: "Rua Augusta 1", city: "Lisboa" });
    expect(body.items).toEqual([
      { productId: "p1", quantity: 1, name: "Cama Alba", price: 359.99, options: [{ kind: "size", value: "160x200" }] },
      // v2: vai o grupo, nunca o acréscimo (o servidor usa o da ficha)
      { productId: "p2", quantity: 1, name: "Sofá Teste", price: 449.99, options: [{ kind: "color", value: "Cinza", group: "cor-estrutura" }] },
    ]);
  });
});
