import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecurityPartnerRequestDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecurityPartnerRequestDetailPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecurityPartnerRequestDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/partner-requests/$id/")({
  component: RouteComponent,
});
