import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ObjectDetailPage = lazy(() => import("@/pages/ObjectDetailPage"));

function RouteComponent() {
  return (
    <ObjectDetailPage />
  );
}

export const Route = createFileRoute("/_crm/objects/$type/$id/")({
  component: RouteComponent,
});
