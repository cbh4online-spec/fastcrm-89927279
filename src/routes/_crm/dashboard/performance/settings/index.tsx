import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PerformanceSettingsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/performance/PerformanceSettingsPage")));

function RouteComponent() {
  return (
    <PerformanceSettingsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/settings/")({
  component: RouteComponent,
});
