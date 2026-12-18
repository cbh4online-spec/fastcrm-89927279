import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

// Store admin pages (dashboard)
const StoreOrdersPage = lazy(() => import("@/pages/StoreOrdersPage"));

function RouteComponent() {
  return (
    <StoreOrdersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-orders/")({
  component: RouteComponent,
});
