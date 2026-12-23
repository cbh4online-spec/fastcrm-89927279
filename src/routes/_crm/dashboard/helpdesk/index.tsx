import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HelpdeskDashboard = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/helpdesk/HelpdeskDashboard")));

function RouteComponent() {
  return (
    <HelpdeskDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/")({
  component: RouteComponent,
});
