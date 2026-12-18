import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Products = lazy(() => import("@/pages/Products"));

function RouteComponent() {
  return (
    <Products />
  );
}

export const Route = createFileRoute("/_crm/dashboard/products/")({
  component: RouteComponent,
});
