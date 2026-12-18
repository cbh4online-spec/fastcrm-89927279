import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreCatalogViewPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreCatalogViewPage")));

function RouteComponent() {
  return (
    <StoreCatalogViewPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/catalog/$catalogSlug/")({
  component: RouteComponent,
});
