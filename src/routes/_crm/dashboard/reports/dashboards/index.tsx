import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsDashboards = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsDashboards")));

function RouteComponent() {
  return (
    <ReportsDashboards />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/dashboards/")({
  component: RouteComponent,
});
