import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PipelineMetricsPage = lazy(() => import("@/pages/performance/PipelineMetricsPage"));

function RouteComponent() {
  return (
    <PipelineMetricsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/metrics/")({
  component: RouteComponent,
});
