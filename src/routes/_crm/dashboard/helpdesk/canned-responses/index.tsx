import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HelpdeskCannedResponses = lazy(() => import("@/pages/dashboard/helpdesk/HelpdeskCannedResponses"));

function RouteComponent() {
  return (
    <HelpdeskCannedResponses />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/canned-responses/")({
  component: RouteComponent,
});
