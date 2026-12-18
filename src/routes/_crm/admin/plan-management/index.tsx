import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PlanManagementPage = lazy(() => import("@/pages/PlanManagementPage"));

function RouteComponent() {
  return (
    <PlanManagementPage />
  );
}

export const Route = createFileRoute("/_crm/admin/plan-management/")({
  component: RouteComponent,
});
