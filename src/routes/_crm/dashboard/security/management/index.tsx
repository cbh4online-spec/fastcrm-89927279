import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityManagementPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecurityManagementPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityManagementPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/management/")({
  component: RouteComponent,
});
