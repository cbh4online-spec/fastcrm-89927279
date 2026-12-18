import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsSales = lazy(() => import("@/pages/ReportsSales"));

function RouteComponent() {
  return (
    <ReportsSales />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/sales/")({
  component: RouteComponent,
});
