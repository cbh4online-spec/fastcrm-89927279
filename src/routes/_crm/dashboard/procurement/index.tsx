import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProcurementDashboardPage = lazy(() => import("@/pages/procurement/ProcurementDashboardPage"));

function RouteComponent() {
  return (
    <ProcurementDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/")({
  component: RouteComponent,
});
