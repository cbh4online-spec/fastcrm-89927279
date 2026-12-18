import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RFQsDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/RFQsDashboardPage")));

function RouteComponent() {
  return (
    <RFQsDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/rfqs-dashboard/")({
  component: RouteComponent,
});
