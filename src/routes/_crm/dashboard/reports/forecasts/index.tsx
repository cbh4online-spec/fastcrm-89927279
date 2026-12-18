import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsForecasts = lazy(() => import("@/pages/ReportsForecasts"));

function RouteComponent() {
  return (
    <ReportsForecasts />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/forecasts/")({
  component: RouteComponent,
});
