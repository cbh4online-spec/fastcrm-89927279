import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityManagementPage = lazy(() => import("@/pages/security/SecurityManagementPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityManagementPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/management/")({
  component: RouteComponent,
});
