import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HelpdeskCSAT = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/helpdesk/HelpdeskCSAT")));

function RouteComponent() {
  return (
    <HelpdeskCSAT />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/csat/")({
  component: RouteComponent,
});
