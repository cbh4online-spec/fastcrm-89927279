import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

// HR module pages
const HRDashboardPage = lazy(() => import("@/pages/dashboard/hr/HRDashboardPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRDashboardPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/")({
  component: RouteComponent,
});
