import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ReportsGroup = lazy(() => import("@/pages/ReportsGroup"));

function RouteComponent() {
  return (
    <ReportsGroup />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/group/")({
  component: RouteComponent,
});
