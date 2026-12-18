import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CollectionsImportPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/collections/pages/CollectionsImportPage")));

function RouteComponent() {
  return (
    <CollectionsImportPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/collections/import/")({
  component: RouteComponent,
});
