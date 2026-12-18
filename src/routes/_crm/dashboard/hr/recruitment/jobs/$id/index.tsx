import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const JobOpeningDetailPage = lazy(() => import("@/pages/dashboard/hr/recruitment/JobOpeningDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><JobOpeningDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/recruitment/jobs/$id/")({
  component: RouteComponent,
});
