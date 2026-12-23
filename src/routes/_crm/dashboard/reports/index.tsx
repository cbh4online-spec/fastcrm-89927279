import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsOverview = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsOverview")));

function RouteComponent() {
  return (
    <ReportsOverview />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/")({
  component: RouteComponent,
});
