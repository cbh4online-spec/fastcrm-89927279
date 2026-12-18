import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityMaintenancePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecurityMaintenancePage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityMaintenancePage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/maintenance/")({
  component: RouteComponent,
});
