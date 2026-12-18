import { createFileRoute } from "@tanstack/react-router";
import { StoreErrorBoundary } from "@/components/store/StoreErrorBoundary";
import { lazy } from "react";

const StoreProductPage = lazy(() => import("@/pages/store/StoreProductPage"));

function RouteComponent() {
  return (
    <StoreErrorBoundary><StoreProductPage /></StoreErrorBoundary>
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/product/$productId/")({
  component: RouteComponent,
});
