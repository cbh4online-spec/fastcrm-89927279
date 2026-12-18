import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportDashboardView = lazy(() => import("@/pages/ReportDashboardView"));

function RouteComponent() {
  return (
    <ReportDashboardView />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/dashboards/$id/")({
  component: RouteComponent,
});
