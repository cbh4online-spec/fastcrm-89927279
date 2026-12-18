import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EventsManagementPage = lazy(() => import("@/components/events/EventsManagementPage"));

function RouteComponent() {
  return (
    <EventsManagementPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/events/")({
  component: RouteComponent,
});
