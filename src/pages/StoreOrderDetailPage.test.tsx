import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "@/lib/router-compat-testing";
import StoreOrderDetailPage from "./StoreOrderDetailPage";

const detail = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/useStoreOrderDetail", () => ({ useStoreOrderDetail: detail }));
vi.mock("@/components/layout/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({ currentWorkspace: { id: "ws" } }),
}));
vi.mock("@/integrations/supabase/client", () => {
  const query = {
    select: () => query,
    eq: () => query,
    order: async () => ({ data: [], error: null }),
  };
  return { supabase: { from: () => query } };
});

const mount = (state: Record<string, unknown>) => {
  detail.mockReturnValue({ isLoading: false, isError: false, ...state });
  render(
    <HelmetProvider>
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={["/dashboard/store-orders/o1"]}>
          <StoreOrderDetailPage />
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );
};

describe("detalhe da encomenda da loja", () => {
  it("mostra uma encomenda paga sem associações, com o campo de rastreio", async () => {
    mount({
      data: {
        id: "o1",
        order_number: "1002",
        status: "paid",
        customer_name: "Ana",
        customer_email: "ana@example.com",
        items: [
          {
            name: "Cartão",
            quantity: 2,
            unit_price: 0.27,
            lead_time: "3 dias úteis",
          },
        ],
        subtotal: 0.54,
        shipping_cost: 0,
        tax_total: 0,
        total: 0.54,
        billing_address: null,
        shipping_address: { name: "Ana", line2: null, city: "Lisboa" },
        pricing_breakdown: { subtotal: 0.54 },
        created_at: "2026-12-26T14:45:00Z",
        paid_at: "2026-12-26T14:46:00Z",
        contacts: null,
        companies: null,
        opportunities: null,
        marketing_campaigns: null,
      },
    });
    expect(
      await screen.findByRole("heading", { name: /1002/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Guardar e Notificar/ }),
    ).toBeDisabled();
  });

  it("uma falha de leitura não se confunde com uma encomenda inexistente", async () => {
    mount({ data: undefined, isError: true });
    expect(
      await screen.findByText("Não foi possível abrir a encomenda."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Encomenda não encontrada."),
    ).not.toBeInTheDocument();
  });
});
