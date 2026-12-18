import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HelpdeskAutomations = lazy(() => import("@/pages/dashboard/helpdesk/HelpdeskAutomations"));

function RouteComponent() {
  return (
    <HelpdeskAutomations />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/automations/")({
  component: RouteComponent,
});
