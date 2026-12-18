import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityDashboardPage = lazy(() => import("@/pages/security/SecurityDashboardPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityDashboardPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/")({
  component: RouteComponent,
});
