import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EventMatrixPage = lazy(() => import("@/pages/EventMatrixPage"));

function RouteComponent() {
  return (
    <EventMatrixPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/event-matrix/")({
  component: RouteComponent,
});
