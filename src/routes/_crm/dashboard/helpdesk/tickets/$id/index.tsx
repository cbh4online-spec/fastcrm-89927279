import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HelpdeskTicketDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/helpdesk/HelpdeskTicketDetail")));

function RouteComponent() {
  return (
    <HelpdeskTicketDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/tickets/$id/")({
  component: RouteComponent,
});
