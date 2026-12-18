import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HelpdeskTicketDetail = lazy(() => import("@/pages/dashboard/helpdesk/HelpdeskTicketDetail"));

function RouteComponent() {
  return (
    <HelpdeskTicketDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/tickets/$id/")({
  component: RouteComponent,
});
