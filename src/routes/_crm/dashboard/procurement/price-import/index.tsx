import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SupplierPriceImportPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/SupplierPriceImportPage")));

function RouteComponent() {
  return (
    <SupplierPriceImportPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/price-import/")({
  component: RouteComponent,
});
