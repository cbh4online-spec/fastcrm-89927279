import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HelpdeskSLAPolicies = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/helpdesk/HelpdeskSLAPolicies")));

function RouteComponent() {
  return (
    <HelpdeskSLAPolicies />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/sla-policies/")({
  component: RouteComponent,
});
