import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SupplierProductsPage = lazy(() => import("@/pages/procurement/SupplierProductsPage"));

function RouteComponent() {
  return (
    <SupplierProductsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/catalog/")({
  component: RouteComponent,
});
