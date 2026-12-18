import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const CandidatesPage = lazy(() => import("@/pages/dashboard/hr/recruitment/CandidatesPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><CandidatesPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/recruitment/candidates/")({
  component: RouteComponent,
});
