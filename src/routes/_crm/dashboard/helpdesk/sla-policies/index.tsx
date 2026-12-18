import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HelpdeskSLAPolicies = lazy(() => import("@/pages/dashboard/helpdesk/HelpdeskSLAPolicies"));

function RouteComponent() {
  return (
    <HelpdeskSLAPolicies />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/sla-policies/")({
  component: RouteComponent,
});
