import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/router-compat", () => ({
  useParams: () => ({ workspaceSlug: "loja" }),
  useSearchParams: () => [new URLSearchParams()],
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock("@/components/store/StoreHeader", () => ({ StoreHeader: () => null }));
vi.mock("@/hooks/store/useStorePurchaseTracking", () => ({
  useStorePurchaseTracking: () => undefined,
}));
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));

import StoreSuccessPage from "./StoreSuccessPage";

describe("StoreSuccessPage", () => {
  it("abre para um visitante sem sessão nem contexto do CRM", () => {
    render(
      <HelmetProvider>
        <QueryClientProvider client={new QueryClient()}>
          <StoreSuccessPage />
        </QueryClientProvider>
      </HelmetProvider>,
    );
    expect(
      screen.getByRole("heading", { name: "Compra Confirmada!" }),
    ).toBeTruthy();
  });
});
