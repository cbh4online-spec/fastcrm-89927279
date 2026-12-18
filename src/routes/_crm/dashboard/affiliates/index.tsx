import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AffiliateDashboardPage = lazy(() => import("@/pages/AffiliateDashboardPage"));

function RouteComponent() {
  return (
    <AffiliateDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/affiliates/")({
  component: RouteComponent,
});
