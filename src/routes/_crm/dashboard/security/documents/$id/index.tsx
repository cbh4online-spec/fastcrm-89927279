import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityDocumentDetailPage = lazy(() => import("@/pages/security/SecurityDocumentDetailPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityDocumentDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/documents/$id/")({
  component: RouteComponent,
});
