import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ForecastCenterPage = lazy(() => import("@/pages/ForecastCenterPage"));

function RouteComponent() {
  return (
    <ForecastCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/forecast/")({
  component: RouteComponent,
});
