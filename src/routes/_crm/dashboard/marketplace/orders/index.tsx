import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketplaceOrdersPage = lazy(() => import("@/pages/dashboard/marketplace/MarketplaceOrdersPage"));

function RouteComponent() {
  return (
    <MarketplaceOrdersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/orders/")({
  component: RouteComponent,
});
