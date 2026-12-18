import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EventRsvpResponse = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/EventRsvpResponse")));

function RouteComponent() {
  return (
    <EventRsvpResponse />
  );
}

export const Route = createFileRoute("/_crm/event-rsvp/")({
  component: RouteComponent,
});
