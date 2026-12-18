import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const InvoiceDetail = lazy(() => import("@/pages/InvoiceDetail"));

function RouteComponent() {
  return (
    <InvoiceDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/invoices/$id/")({
  component: RouteComponent,
});
