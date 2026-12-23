import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsGrowth = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsGrowth")));

function RouteComponent() {
  return (
    <ReportsGrowth />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/growth/")({
  component: RouteComponent,
});
