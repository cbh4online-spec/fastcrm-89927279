import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SupplierProductsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/SupplierProductsPage")));

function RouteComponent() {
  return (
    <SupplierProductsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/catalog/")({
  component: RouteComponent,
});
