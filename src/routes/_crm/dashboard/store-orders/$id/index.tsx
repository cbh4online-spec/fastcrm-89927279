import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreOrderDetailPage = lazy(() => import("@/pages/StoreOrderDetailPage"));

function RouteComponent() {
  return (
    <StoreOrderDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-orders/$id/")({
  component: RouteComponent,
});
