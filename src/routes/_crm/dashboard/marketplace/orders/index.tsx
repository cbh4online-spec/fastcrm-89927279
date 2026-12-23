import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MarketplaceOrdersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/marketplace/MarketplaceOrdersPage")));

function RouteComponent() {
  return (
    <MarketplaceOrdersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/orders/")({
  component: RouteComponent,
});
