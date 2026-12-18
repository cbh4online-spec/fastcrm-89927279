import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HROnboardingPage = lazy(() => import("@/pages/dashboard/hr/HROnboardingPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HROnboardingPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/onboarding/")({
  component: RouteComponent,
});
