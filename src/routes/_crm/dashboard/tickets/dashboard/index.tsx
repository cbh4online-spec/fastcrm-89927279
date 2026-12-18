import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const TicketsDashboard = lazy(() => import("@/pages/dashboard/tickets/TicketsDashboard"));

function RouteComponent() {
  return (
    <TicketsDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tickets/dashboard/")({
  component: RouteComponent,
});
