import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsFinancial = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsFinancial")));

function RouteComponent() {
  return (
    <ReportsFinancial />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/financial/")({
  component: RouteComponent,
});
