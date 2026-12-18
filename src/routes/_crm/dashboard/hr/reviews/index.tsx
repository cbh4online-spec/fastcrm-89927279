import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRPerformanceReviewsPage = lazy(() => import("@/pages/dashboard/hr/HRPerformanceReviewsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRPerformanceReviewsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/reviews/")({
  component: RouteComponent,
});
