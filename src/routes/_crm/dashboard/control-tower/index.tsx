import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ControlTowerPage = lazy(() => import("@/pages/ControlTowerPage"));

function RouteComponent() {
  return (
    <ControlTowerPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/control-tower/")({
  component: RouteComponent,
});
