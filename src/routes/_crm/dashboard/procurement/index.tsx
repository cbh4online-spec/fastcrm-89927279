import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProcurementDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/ProcurementDashboardPage")));

function RouteComponent() {
  return (
    <ProcurementDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/")({
  component: RouteComponent,
});
