import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const TicketDetail = lazy(() => import("@/pages/dashboard/tickets/TicketDetail"));

function RouteComponent() {
  return (
    <TicketDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tickets/$id/")({
  component: RouteComponent,
});
