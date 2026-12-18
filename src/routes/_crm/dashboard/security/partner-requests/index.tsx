import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityPartnerRequestsPage = lazy(() => import("@/pages/security/SecurityPartnerRequestsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityPartnerRequestsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/partner-requests/")({
  component: RouteComponent,
});
