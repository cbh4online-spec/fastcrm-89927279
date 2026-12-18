import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityProposalDetailPage = lazy(() => import("@/pages/security/SecurityProposalDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityProposalDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/proposals/$id/")({
  component: RouteComponent,
});
