import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityContractsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecurityContractsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityContractsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/contracts/")({
  component: RouteComponent,
});
