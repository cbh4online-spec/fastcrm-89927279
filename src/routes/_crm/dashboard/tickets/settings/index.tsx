import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const TicketsSettings = lazy(() => import("@/pages/dashboard/tickets/TicketsSettings"));

function RouteComponent() {
  return (
    <TicketsSettings />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tickets/settings/")({
  component: RouteComponent,
});
