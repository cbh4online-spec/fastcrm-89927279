import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityContractsPage = lazy(() => import("@/pages/security/SecurityContractsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityContractsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/contracts/")({
  component: RouteComponent,
});
