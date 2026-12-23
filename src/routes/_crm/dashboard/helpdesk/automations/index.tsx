import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HelpdeskAutomations = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/helpdesk/HelpdeskAutomations")));

function RouteComponent() {
  return (
    <HelpdeskAutomations />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/automations/")({
  component: RouteComponent,
});
