import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRAbsencesPage = lazy(() => import("@/pages/dashboard/hr/HRAbsencesPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRAbsencesPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/absences/")({
  component: RouteComponent,
});
