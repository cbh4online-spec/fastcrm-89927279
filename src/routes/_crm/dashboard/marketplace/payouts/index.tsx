import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketplacePayoutsPage = lazy(() => import("@/pages/dashboard/marketplace/MarketplacePayoutsPage"));

function RouteComponent() {
  return (
    <MarketplacePayoutsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/payouts/")({
  component: RouteComponent,
});
