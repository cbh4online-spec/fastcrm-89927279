import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PerformanceSettingsPage = lazy(() => import("@/pages/performance/PerformanceSettingsPage"));

function RouteComponent() {
  return (
    <PerformanceSettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/settings/")({
  component: RouteComponent,
});
