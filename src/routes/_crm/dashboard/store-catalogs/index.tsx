import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProductCatalogListPage = lazy(() => import("@/pages/ProductCatalogListPage"));

function RouteComponent() {
  return (
    <ProductCatalogListPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-catalogs/")({
  component: RouteComponent,
});
