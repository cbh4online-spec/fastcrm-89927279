import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreAnalyticsPage = lazy(() => import("@/pages/StoreAnalyticsPage"));

function RouteComponent() {
  return (
    <StoreAnalyticsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-analytics/")({
  component: RouteComponent,
});
