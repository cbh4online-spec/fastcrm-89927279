import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GrowthIntelligencePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/growth/GrowthIntelligencePage")));

function RouteComponent() {
  return (
    <GrowthIntelligencePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/growth/")({
  component: RouteComponent,
});
