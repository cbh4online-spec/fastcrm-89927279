import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HROnboardingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/HROnboardingPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HROnboardingPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/onboarding/")({
  component: RouteComponent,
});
