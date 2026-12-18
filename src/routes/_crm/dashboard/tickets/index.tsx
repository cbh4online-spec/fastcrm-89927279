import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const TicketsList = lazy(() => import("@/pages/dashboard/tickets/TicketsList"));

function RouteComponent() {
  return (
    <TicketsList />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tickets/")({
  component: RouteComponent,
});
