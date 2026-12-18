import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsDashboards = lazy(() => import("@/pages/ReportsDashboards"));

function RouteComponent() {
  return (
    <ReportsDashboards />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/dashboards/")({
  component: RouteComponent,
});
