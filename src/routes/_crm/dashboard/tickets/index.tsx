import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const TicketsList = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/tickets/TicketsList")));

function RouteComponent() {
  return (
    <TicketsList />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tickets/")({
  component: RouteComponent,
});
