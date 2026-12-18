import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StrategyCenterPage = lazy(() => import("@/pages/StrategyCenterPage"));

function RouteComponent() {
  return (
    <StrategyCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/strategy/")({
  component: RouteComponent,
});
