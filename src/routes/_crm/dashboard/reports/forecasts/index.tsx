import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsForecasts = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsForecasts")));

function RouteComponent() {
  return (
    <ReportsForecasts />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/forecasts/")({
  component: RouteComponent,
});
