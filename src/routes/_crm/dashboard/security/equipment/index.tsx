import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityEquipmentPage = lazy(() => import("@/pages/security/SecurityEquipmentPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityEquipmentPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/equipment/")({
  component: RouteComponent,
});
