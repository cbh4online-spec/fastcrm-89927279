import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRFeedbackPage = lazy(() => import("@/pages/dashboard/hr/HRFeedbackPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRFeedbackPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/feedback/")({
  component: RouteComponent,
});
