import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProductCatalogEditorPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProductCatalogEditorPage")));

function RouteComponent() {
  return (
    <ProductCatalogEditorPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-catalogs/$id/edit/")({
  component: RouteComponent,
});
