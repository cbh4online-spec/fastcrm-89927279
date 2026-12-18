import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EventRsvpResponse = lazy(() => import("@/pages/EventRsvpResponse"));

function RouteComponent() {
  return (
    <EventRsvpResponse />
  );
}

export const Route = createFileRoute("/_crm/event-rsvp/")({
  component: RouteComponent,
});
