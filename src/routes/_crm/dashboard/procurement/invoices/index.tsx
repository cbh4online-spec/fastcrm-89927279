import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SupplierInvoicesPage = lazy(() => import("@/pages/procurement/SupplierInvoicesPage"));

function RouteComponent() {
  return (
    <SupplierInvoicesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/invoices/")({
  component: RouteComponent,
});
