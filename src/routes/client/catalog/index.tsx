import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientCatalogLookbookPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientCatalogLookbookPage")));

function RouteComponent() {
  return (
    <ClientCatalogLookbookPage />
  );
}

export const Route = createFileRoute("/client/catalog/")({
  component: RouteComponent,
});
