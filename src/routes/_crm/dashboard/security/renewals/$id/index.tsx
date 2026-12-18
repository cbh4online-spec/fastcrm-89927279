import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityRenewalDetailPage = lazy(() => import("@/pages/security/SecurityRenewalDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityRenewalDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/renewals/$id/")({
  component: RouteComponent,
});
