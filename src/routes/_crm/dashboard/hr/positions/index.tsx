import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRPositionsPage = lazy(() => import("@/pages/dashboard/hr/HRPositionsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRPositionsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/positions/")({
  component: RouteComponent,
});
