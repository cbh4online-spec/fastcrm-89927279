import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EventMapPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/EventMapPage")));

function RouteComponent() {
  return (
    <EventMapPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/events/")({
  component: RouteComponent,
});
