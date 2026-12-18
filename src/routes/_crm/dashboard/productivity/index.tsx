import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProductivityPage = lazy(() => import("@/pages/ProductivityPage"));

function RouteComponent() {
  return (
    <ProductivityPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/productivity/")({
  component: RouteComponent,
});
