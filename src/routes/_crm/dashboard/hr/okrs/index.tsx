import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

// Performance & OKRs pages
const HROKRsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/HROKRsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HROKRsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/okrs/")({
  component: RouteComponent,
});
