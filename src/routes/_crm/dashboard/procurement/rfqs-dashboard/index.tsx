import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RFQsDashboardPage = lazy(() => import("@/pages/procurement/RFQsDashboardPage"));

function RouteComponent() {
  return (
    <RFQsDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/rfqs-dashboard/")({
  component: RouteComponent,
});
