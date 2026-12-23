import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecuritySystemsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecuritySystemsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecuritySystemsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/systems/")({
  component: RouteComponent,
});
