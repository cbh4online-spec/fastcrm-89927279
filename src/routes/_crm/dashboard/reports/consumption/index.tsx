import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsConsumption = lazy(() => import("@/pages/ReportsConsumption"));

function RouteComponent() {
  return (
    <ReportsConsumption />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/consumption/")({
  component: RouteComponent,
});
