import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RevenueOverviewPage = lazy(() => import("@/pages/RevenueOverviewPage"));

function RouteComponent() {
  return (
    <RevenueOverviewPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue/")({
  component: RouteComponent,
});
