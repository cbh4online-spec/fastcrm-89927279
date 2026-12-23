import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientCatalogPagesAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientCatalogPagesAdminPage")));

function RouteComponent() {
  return (
    <ClientCatalogPagesAdminPage />
  );
}

export const Route = createFileRoute("/client/admin/catalog-pages/")({
  component: RouteComponent,
});
