import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MarketplaceAdmin = lazy(() => import("@/pages/admin/MarketplaceAdmin"));

function RouteComponent() {
  return (
    <MarketplaceAdmin />
  );
}

export const Route = createFileRoute("/_crm/dashboard/admin/marketplace/")({
  component: RouteComponent,
});
