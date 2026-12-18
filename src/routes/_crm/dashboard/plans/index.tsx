import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PlansComparisonPage = lazy(() => import("@/pages/PlansComparisonPage"));

function RouteComponent() {
  return (
    <PlansComparisonPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/plans/")({
  component: RouteComponent,
});
