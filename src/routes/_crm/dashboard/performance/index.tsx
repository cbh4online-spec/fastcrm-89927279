import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PerformanceDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/performance/PerformanceDashboardPage")));

function RouteComponent() {
  return (
    <PerformanceDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/")({
  component: RouteComponent,
});
