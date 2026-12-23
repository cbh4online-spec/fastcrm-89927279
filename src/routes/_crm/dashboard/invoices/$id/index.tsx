import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const InvoiceDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/InvoiceDetail")));

function RouteComponent() {
  return (
    <InvoiceDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/invoices/$id/")({
  component: RouteComponent,
});
