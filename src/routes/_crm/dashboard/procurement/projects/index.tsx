import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProcurementProjectsPage = lazy(() => import("@/pages/procurement/ProcurementProjectsPage"));

function RouteComponent() {
  return (
    <ProcurementProjectsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/projects/")({
  component: RouteComponent,
});
