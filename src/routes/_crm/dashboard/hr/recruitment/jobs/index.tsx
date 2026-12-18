import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const JobOpeningsPage = lazy(() => import("@/pages/dashboard/hr/recruitment/JobOpeningsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><JobOpeningsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/recruitment/jobs/")({
  component: RouteComponent,
});
