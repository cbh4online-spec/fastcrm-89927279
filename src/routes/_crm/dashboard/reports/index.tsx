import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsOverview = lazy(() => import("@/pages/ReportsOverview"));

function RouteComponent() {
  return (
    <ReportsOverview />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/")({
  component: RouteComponent,
});
