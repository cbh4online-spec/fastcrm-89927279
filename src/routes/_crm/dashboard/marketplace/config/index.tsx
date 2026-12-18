import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketplaceConfigPage = lazy(() => import("@/pages/dashboard/marketplace/MarketplaceConfigPage"));

function RouteComponent() {
  return (
    <MarketplaceConfigPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/config/")({
  component: RouteComponent,
});
