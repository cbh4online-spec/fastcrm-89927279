import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRTimeTrackingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/HRTimeTrackingPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRTimeTrackingPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/time-tracking/")({
  component: RouteComponent,
});
