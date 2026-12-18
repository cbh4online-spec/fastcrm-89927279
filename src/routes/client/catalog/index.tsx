import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientCatalogLookbookPage = lazy(() => import("@/pages/client/ClientCatalogLookbookPage"));

function RouteComponent() {
  return (
    <ClientCatalogLookbookPage />
  );
}

export const Route = createFileRoute("/client/catalog/")({
  component: RouteComponent,
});
