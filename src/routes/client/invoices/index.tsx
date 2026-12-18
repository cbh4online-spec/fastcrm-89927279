import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientInvoicesPage = lazy(() => import("@/pages/client/ClientInvoicesPage"));

function RouteComponent() {
  return (
    <ClientInvoicesPage />
  );
}

export const Route = createFileRoute("/client/invoices/")({
  component: RouteComponent,
});
