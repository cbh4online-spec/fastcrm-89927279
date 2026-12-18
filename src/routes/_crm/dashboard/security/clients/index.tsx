import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityClientsPage = lazy(() => import("@/pages/security/SecurityClientsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityClientsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/clients/")({
  component: RouteComponent,
});
