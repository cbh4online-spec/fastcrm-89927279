import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CollectionCaseDetailPage = lazy(() => import("@/modules/collections/pages/CollectionCaseDetailPage"));

function RouteComponent() {
  return (
    <CollectionCaseDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/collections/$id/")({
  component: RouteComponent,
});
