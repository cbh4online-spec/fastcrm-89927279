import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityOccurrenceDetailPage = lazy(() => import("@/pages/security/SecurityOccurrenceDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityOccurrenceDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/occurrences/$id/")({
  component: RouteComponent,
});
