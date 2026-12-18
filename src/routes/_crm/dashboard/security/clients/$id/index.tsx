import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityClientDetailPage = lazy(() => import("@/pages/security/SecurityClientDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityClientDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/clients/$id/")({
  component: RouteComponent,
});
