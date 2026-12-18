import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProcurementProjectDetailPage = lazy(() => import("@/pages/procurement/ProcurementProjectDetailPage"));

function RouteComponent() {
  return (
    <ProcurementProjectDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/projects/$id/")({
  component: RouteComponent,
});
