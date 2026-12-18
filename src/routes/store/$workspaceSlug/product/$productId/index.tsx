import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { StoreErrorBoundary } from "@/components/store/StoreErrorBoundary";
import { lazy } from "react";

const StoreProductPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreProductPage")));

function RouteComponent() {
  return (
    <StoreErrorBoundary><StoreProductPage /></StoreErrorBoundary>
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/product/$productId/")({
  component: RouteComponent,
});
