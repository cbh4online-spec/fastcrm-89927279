import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecuritySitesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecuritySitesPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecuritySitesPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/sites/")({
  component: RouteComponent,
});
