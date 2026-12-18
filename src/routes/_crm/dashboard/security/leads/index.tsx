import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityLeadsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecurityLeadsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityLeadsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/leads/")({
  component: RouteComponent,
});
