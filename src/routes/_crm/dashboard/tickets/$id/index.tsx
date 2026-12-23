import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const TicketDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/tickets/TicketDetail")));

function RouteComponent() {
  return (
    <TicketDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tickets/$id/")({
  component: RouteComponent,
});
