import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecuritySystemsPage = lazy(() => import("@/pages/security/SecuritySystemsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecuritySystemsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/systems/")({
  component: RouteComponent,
});
