import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EventDetailPage = lazy(() => import("@/components/events/EventDetailPage"));

function RouteComponent() {
  return (
    <EventDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/events/$eventId/")({
  component: RouteComponent,
});
