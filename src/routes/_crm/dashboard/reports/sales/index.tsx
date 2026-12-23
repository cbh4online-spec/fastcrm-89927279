import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsSales = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsSales")));

function RouteComponent() {
  return (
    <ReportsSales />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/sales/")({
  component: RouteComponent,
});
