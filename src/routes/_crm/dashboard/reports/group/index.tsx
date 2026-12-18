import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsGroup = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsGroup")));

function RouteComponent() {
  return (
    <ReportsGroup />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/group/")({
  component: RouteComponent,
});
