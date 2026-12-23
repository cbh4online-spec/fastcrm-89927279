import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PerformanceTVModePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/performance/PerformanceTVModePage")));

function RouteComponent() {
  return (
    <PerformanceTVModePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/tv-mode/")({
  component: RouteComponent,
});
