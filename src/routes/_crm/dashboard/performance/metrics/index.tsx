import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PipelineMetricsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/performance/PipelineMetricsPage")));

function RouteComponent() {
  return (
    <PipelineMetricsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/metrics/")({
  component: RouteComponent,
});
