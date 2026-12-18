import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CollectionCaseDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/collections/pages/CollectionCaseDetailPage")));

function RouteComponent() {
  return (
    <CollectionCaseDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/collections/$id/")({
  component: RouteComponent,
});
