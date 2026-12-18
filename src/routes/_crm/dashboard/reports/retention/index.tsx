import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsRetention = lazy(() => import("@/pages/ReportsRetention"));

function RouteComponent() {
  return (
    <ReportsRetention />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/retention/")({
  component: RouteComponent,
});
