import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreOrderTrackingPage = lazy(() => import("@/pages/store/StoreOrderTrackingPage"));

function RouteComponent() {
  return (
    <StoreOrderTrackingPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/order/$orderId/")({
  component: RouteComponent,
});
