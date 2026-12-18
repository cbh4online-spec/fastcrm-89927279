import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityMaintenanceVisitDetailPage = lazy(() => import("@/pages/security/SecurityMaintenanceVisitDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityMaintenanceVisitDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/maintenance/$id/")({
  component: RouteComponent,
});
