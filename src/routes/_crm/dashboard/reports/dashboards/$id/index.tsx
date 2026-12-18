import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportDashboardView = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportDashboardView")));

function RouteComponent() {
  return (
    <ReportDashboardView />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/dashboards/$id/")({
  component: RouteComponent,
});
