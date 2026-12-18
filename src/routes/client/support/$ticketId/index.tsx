import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientTicketDetailPage = lazy(() => import("@/pages/client/ClientTicketDetailPage"));

function RouteComponent() {
  return (
    <ClientTicketDetailPage />
  );
}

export const Route = createFileRoute("/client/support/$ticketId/")({
  component: RouteComponent,
});
