import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRDepartmentsPage = lazy(() => import("@/pages/dashboard/hr/HRDepartmentsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRDepartmentsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/departments/")({
  component: RouteComponent,
});
