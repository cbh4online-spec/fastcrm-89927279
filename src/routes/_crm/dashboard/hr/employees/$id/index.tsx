import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HREmployeeDetailPage = lazy(() => import("@/pages/dashboard/hr/HREmployeeDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HREmployeeDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/employees/$id/")({
  component: RouteComponent,
});
