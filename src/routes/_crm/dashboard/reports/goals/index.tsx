import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsGoals = lazy(() => import("@/pages/ReportsGoals"));

function RouteComponent() {
  return (
    <ReportsGoals />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/goals/")({
  component: RouteComponent,
});
