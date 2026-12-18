import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RevenueRadarPage = lazy(() => import("@/pages/RevenueRadarPage"));

function RouteComponent() {
  return (
    <RevenueRadarPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue-radar/")({
  component: RouteComponent,
});
