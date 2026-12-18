import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityOccurrencesPage = lazy(() => import("@/pages/security/SecurityOccurrencesPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityOccurrencesPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/occurrences/")({
  component: RouteComponent,
});
