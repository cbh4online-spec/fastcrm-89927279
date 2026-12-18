import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HelpdeskCannedResponses = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/helpdesk/HelpdeskCannedResponses")));

function RouteComponent() {
  return (
    <HelpdeskCannedResponses />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/canned-responses/")({
  component: RouteComponent,
});
