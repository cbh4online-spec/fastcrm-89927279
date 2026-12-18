import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityProposalsPage = lazy(() => import("@/pages/security/SecurityProposalsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityProposalsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/proposals/")({
  component: RouteComponent,
});
