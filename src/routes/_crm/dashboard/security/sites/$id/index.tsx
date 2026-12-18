import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecuritySiteDetailPage = lazy(() => import("@/pages/security/SecuritySiteDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecuritySiteDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/sites/$id/")({
  component: RouteComponent,
});
