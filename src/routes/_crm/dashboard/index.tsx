import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WeeklyDashboard = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/DashboardEntry")));

function RouteComponent() {
  return (
    <WeeklyDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/")({
  component: RouteComponent,
});
