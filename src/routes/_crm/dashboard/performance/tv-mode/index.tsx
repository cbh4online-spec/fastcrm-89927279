import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PerformanceTVModePage = lazy(() => import("@/pages/performance/PerformanceTVModePage"));

function RouteComponent() {
  return (
    <PerformanceTVModePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/tv-mode/")({
  component: RouteComponent,
});
