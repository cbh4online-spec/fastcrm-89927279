import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientCatalogPage = lazy(() => import("@/pages/client/ClientCatalogPage"));

function RouteComponent() {
  return (
    <ClientCatalogPage />
  );
}

export const Route = createFileRoute("/client/catalog/grid/")({
  component: RouteComponent,
});
