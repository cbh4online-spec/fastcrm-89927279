import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsGoals = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsGoals")));

function RouteComponent() {
  return (
    <ReportsGoals />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/goals/")({
  component: RouteComponent,
});
