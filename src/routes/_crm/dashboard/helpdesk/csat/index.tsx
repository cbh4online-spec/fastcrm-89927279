import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HelpdeskCSAT = lazy(() => import("@/pages/dashboard/helpdesk/HelpdeskCSAT"));

function RouteComponent() {
  return (
    <HelpdeskCSAT />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/csat/")({
  component: RouteComponent,
});
