import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsKPIs = lazy(() => import("@/pages/ReportsKPIs"));

function RouteComponent() {
  return (
    <ReportsKPIs />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/kpis/")({
  component: RouteComponent,
});
