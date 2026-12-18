import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HREmployeesPage = lazy(() => import("@/pages/dashboard/hr/HREmployeesPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HREmployeesPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/employees/")({
  component: RouteComponent,
});
