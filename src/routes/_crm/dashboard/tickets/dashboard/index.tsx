import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const TicketsDashboard = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/tickets/TicketsDashboard")));

function RouteComponent() {
  return (
    <TicketsDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tickets/dashboard/")({
  component: RouteComponent,
});
