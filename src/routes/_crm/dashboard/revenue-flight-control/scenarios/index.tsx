import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const RFCScenariosPage = lazy(() => import("@/pages/RFCScenariosPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="finance.manage"><RFCScenariosPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue-flight-control/scenarios/")({
  component: RouteComponent,
});
