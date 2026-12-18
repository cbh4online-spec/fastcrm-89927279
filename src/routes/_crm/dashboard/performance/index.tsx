import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PerformanceDashboardPage = lazy(() => import("@/pages/performance/PerformanceDashboardPage"));

function RouteComponent() {
  return (
    <PerformanceDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/")({
  component: RouteComponent,
});
