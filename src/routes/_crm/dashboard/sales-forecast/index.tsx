import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SalesForecastPage = lazy(() => import("@/pages/SalesForecastPage"));

function RouteComponent() {
  return (
    <SalesForecastPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/sales-forecast/")({
  component: RouteComponent,
});
