import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CompetitorTrackerPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CompetitorTrackerPage")));

function RouteComponent() {
  return (
    <CompetitorTrackerPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/competitors/")({
  component: RouteComponent,
});
