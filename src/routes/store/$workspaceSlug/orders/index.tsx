import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreOrderHistoryPage = lazy(() => import("@/pages/store/StoreOrderHistoryPage"));

function RouteComponent() {
  return (
    <StoreOrderHistoryPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/orders/")({
  component: RouteComponent,
});
