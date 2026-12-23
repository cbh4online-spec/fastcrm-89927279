import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientInvoicesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientInvoicesPage")));

function RouteComponent() {
  return (
    <ClientInvoicesPage />
  );
}

export const Route = createFileRoute("/client/invoices/")({
  component: RouteComponent,
});
