import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsConsumption = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsConsumption")));

function RouteComponent() {
  return (
    <ReportsConsumption />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/consumption/")({
  component: RouteComponent,
});
