import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientTicketDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientTicketDetailPage")));

function RouteComponent() {
  return (
    <ClientTicketDetailPage />
  );
}

export const Route = createFileRoute("/client/support/$ticketId/")({
  component: RouteComponent,
});
