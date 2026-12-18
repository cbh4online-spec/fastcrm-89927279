import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProcurementNeedsBoardPage = lazy(() => import("@/pages/procurement/ProcurementNeedsBoardPage"));

function RouteComponent() {
  return (
    <ProcurementNeedsBoardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/needs/")({
  component: RouteComponent,
});
