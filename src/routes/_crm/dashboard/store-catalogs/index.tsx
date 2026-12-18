import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProductCatalogListPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProductCatalogListPage")));

function RouteComponent() {
  return (
    <ProductCatalogListPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-catalogs/")({
  component: RouteComponent,
});
