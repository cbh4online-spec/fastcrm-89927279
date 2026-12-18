import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HelpdeskTicketsList = lazy(() => import("@/pages/dashboard/helpdesk/HelpdeskTicketsList"));

function RouteComponent() {
  return (
    <HelpdeskTicketsList />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/tickets/")({
  component: RouteComponent,
});
