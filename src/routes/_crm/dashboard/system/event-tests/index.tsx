import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EventTestsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/EventTestsPage")));

function RouteComponent() {
  return (
    <EventTestsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/event-tests/")({
  component: RouteComponent,
});
