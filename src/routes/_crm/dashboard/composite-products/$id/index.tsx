import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CompositeProductDetailPage = lazy(() => import("@/pages/CompositeProductDetailPage"));

function RouteComponent() {
  return (
    <CompositeProductDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/composite-products/$id/")({
  component: RouteComponent,
});
