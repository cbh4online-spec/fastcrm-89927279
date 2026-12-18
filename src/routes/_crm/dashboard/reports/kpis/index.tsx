import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsKPIs = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsKPIs")));

function RouteComponent() {
  return (
    <ReportsKPIs />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/kpis/")({
  component: RouteComponent,
});
