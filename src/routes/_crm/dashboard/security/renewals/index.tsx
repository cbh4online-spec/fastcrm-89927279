import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityRenewalsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecurityRenewalsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityRenewalsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/renewals/")({
  component: RouteComponent,
});
