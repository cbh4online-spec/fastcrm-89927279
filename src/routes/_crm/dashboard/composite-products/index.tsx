import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CompositeProductsPage = lazy(() => import("@/pages/CompositeProductsPage"));

function RouteComponent() {
  return (
    <CompositeProductsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/composite-products/")({
  component: RouteComponent,
});
