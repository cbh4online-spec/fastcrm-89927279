import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SupplierPriceImportPage = lazy(() => import("@/pages/procurement/SupplierPriceImportPage"));

function RouteComponent() {
  return (
    <SupplierPriceImportPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/price-import/")({
  component: RouteComponent,
});
