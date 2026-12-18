import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WeeklyDashboard = lazy(() => import("@/pages/dashboard/DashboardEntry"));

function RouteComponent() {
  return (
    <WeeklyDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/")({
  component: RouteComponent,
});
