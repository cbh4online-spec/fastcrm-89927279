import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityEquipmentPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecurityEquipmentPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityEquipmentPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/equipment/")({
  component: RouteComponent,
});
