import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientCatalogPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientCatalogPage")));

function RouteComponent() {
  return (
    <ClientCatalogPage />
  );
}

export const Route = createFileRoute("/client/catalog/grid/")({
  component: RouteComponent,
});
