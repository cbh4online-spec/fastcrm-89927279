import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EventDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/components/events/EventDetailPage")));

function RouteComponent() {
  return (
    <EventDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/events/$eventId/")({
  component: RouteComponent,
});
