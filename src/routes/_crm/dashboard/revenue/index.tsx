import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RevenueOverviewPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/RevenueOverviewPage")));

function RouteComponent() {
  return (
    <RevenueOverviewPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue/")({
  component: RouteComponent,
});
