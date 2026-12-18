import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsGrowth = lazy(() => import("@/pages/ReportsGrowth"));

function RouteComponent() {
  return (
    <ReportsGrowth />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/growth/")({
  component: RouteComponent,
});
