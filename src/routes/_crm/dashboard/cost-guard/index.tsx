import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CostGuardPage = lazy(() => import("@/pages/CostGuardPage"));

function RouteComponent() {
  return (
    <CostGuardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/cost-guard/")({
  component: RouteComponent,
});
