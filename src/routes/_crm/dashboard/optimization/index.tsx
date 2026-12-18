import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OptimizationCenterPage = lazy(() => import("@/pages/OptimizationCenterPage"));

function RouteComponent() {
  return (
    <OptimizationCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/optimization/")({
  component: RouteComponent,
});
