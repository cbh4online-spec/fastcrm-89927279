import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const RevenueFlightControlPage = lazy(() => import("@/pages/RevenueFlightControlPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="finance.manage"><RevenueFlightControlPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue-flight-control/")({
  component: RouteComponent,
});
