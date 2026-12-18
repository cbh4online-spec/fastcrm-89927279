import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CollectionsImportPage = lazy(() => import("@/modules/collections/pages/CollectionsImportPage"));

function RouteComponent() {
  return (
    <CollectionsImportPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/collections/import/")({
  component: RouteComponent,
});
