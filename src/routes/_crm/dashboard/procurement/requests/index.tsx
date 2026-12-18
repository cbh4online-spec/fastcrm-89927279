import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PurchaseRequestsPage = lazy(() => import("@/pages/procurement/PurchaseRequestsPage"));

function RouteComponent() {
  return (
    <PurchaseRequestsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/requests/")({
  component: RouteComponent,
});
