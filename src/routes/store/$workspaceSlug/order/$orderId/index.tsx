import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreOrderTrackingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreOrderTrackingPage")));

function RouteComponent() {
  return (
    <StoreOrderTrackingPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/order/$orderId/")({
  component: RouteComponent,
});
