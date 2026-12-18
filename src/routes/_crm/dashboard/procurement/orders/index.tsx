import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PurchaseOrdersPage = lazy(() => import("@/pages/procurement/PurchaseOrdersPage"));

function RouteComponent() {
  return (
    <PurchaseOrdersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/orders/")({
  component: RouteComponent,
});
