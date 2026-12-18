import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsFinancial = lazy(() => import("@/pages/ReportsFinancial"));

function RouteComponent() {
  return (
    <ReportsFinancial />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/financial/")({
  component: RouteComponent,
});
