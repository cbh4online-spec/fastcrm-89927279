import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRCheckinsPage = lazy(() => import("@/pages/dashboard/hr/HRCheckinsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRCheckinsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/checkins/")({
  component: RouteComponent,
});
