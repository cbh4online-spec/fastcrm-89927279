import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientCatalogPagesAdminPage = lazy(() => import("@/pages/client/ClientCatalogPagesAdminPage"));

function RouteComponent() {
  return (
    <ClientCatalogPagesAdminPage />
  );
}

export const Route = createFileRoute("/client/admin/catalog-pages/")({
  component: RouteComponent,
});
