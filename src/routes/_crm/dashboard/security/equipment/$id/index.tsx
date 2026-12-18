import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityEquipmentDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecurityEquipmentDetailPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityEquipmentDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/equipment/$id/")({
  component: RouteComponent,
});
