import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SupplierInvoicesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/SupplierInvoicesPage")));

function RouteComponent() {
  return (
    <SupplierInvoicesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/invoices/")({
  component: RouteComponent,
});
