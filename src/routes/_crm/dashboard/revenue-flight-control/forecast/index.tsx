import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const RFCForecastPage = lazy(() => import("@/pages/RFCForecastPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="finance.manage"><RFCForecastPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue-flight-control/forecast/")({
  component: RouteComponent,
});
