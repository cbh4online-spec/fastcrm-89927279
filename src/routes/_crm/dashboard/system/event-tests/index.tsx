import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EventTestsPage = lazy(() => import("@/pages/EventTestsPage"));

function RouteComponent() {
  return (
    <EventTestsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/event-tests/")({
  component: RouteComponent,
});
