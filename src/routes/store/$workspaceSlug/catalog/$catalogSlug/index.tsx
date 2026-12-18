import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreCatalogViewPage = lazy(() => import("@/pages/store/StoreCatalogViewPage"));

function RouteComponent() {
  return (
    <StoreCatalogViewPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/catalog/$catalogSlug/")({
  component: RouteComponent,
});
