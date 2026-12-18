import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProductCatalogEditorPage = lazy(() => import("@/pages/ProductCatalogEditorPage"));

function RouteComponent() {
  return (
    <ProductCatalogEditorPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-catalogs/$id/edit/")({
  component: RouteComponent,
});
