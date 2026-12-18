import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EventMapPage = lazy(() => import("@/pages/EventMapPage"));

function RouteComponent() {
  return (
    <EventMapPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/events/")({
  component: RouteComponent,
});
