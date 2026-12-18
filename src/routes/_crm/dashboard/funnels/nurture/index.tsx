import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const NurtureDashboardPage = lazy(() => import("@/pages/NurtureDashboardPage"));

function RouteComponent() {
  return (
    <NurtureDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/funnels/nurture/")({
  component: RouteComponent,
});
