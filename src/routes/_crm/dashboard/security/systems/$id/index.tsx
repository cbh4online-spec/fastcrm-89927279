import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const SecuritySystemDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/security/SecuritySystemDetailPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="security.access"><SecuritySystemDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/security/systems/$id/")({
  component: RouteComponent,
});
