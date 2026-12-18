import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const TalentSearchPage = lazy(() => import("@/pages/dashboard/hr/recruitment/TalentSearchPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><TalentSearchPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/recruitment/talent-search/")({
  component: RouteComponent,
});
