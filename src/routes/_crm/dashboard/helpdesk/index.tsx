import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HelpdeskDashboard = lazy(() => import("@/pages/dashboard/helpdesk/HelpdeskDashboard"));

function RouteComponent() {
  return (
    <HelpdeskDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/")({
  component: RouteComponent,
});
