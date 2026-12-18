import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const TicketsSettings = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/tickets/TicketsSettings")));

function RouteComponent() {
  return (
    <TicketsSettings />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tickets/settings/")({
  component: RouteComponent,
});
