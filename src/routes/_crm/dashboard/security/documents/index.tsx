import { createFileRoute } from "@tanstack/react-router";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityDocumentsPage = lazy(() => import("@/pages/security/SecurityDocumentsPage"));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityDocumentsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/documents/")({
  component: RouteComponent,
});
