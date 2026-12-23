import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HelpdeskTicketsList = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/helpdesk/HelpdeskTicketsList")));

function RouteComponent() {
  return (
    <HelpdeskTicketsList />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/tickets/")({
  component: RouteComponent,
});
