import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreCheckoutPage = lazy(() => import("@/pages/store/StoreCheckoutPage"));

function RouteComponent() {
  return (
    <StoreCheckoutPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/checkout/")({
  component: RouteComponent,
});
