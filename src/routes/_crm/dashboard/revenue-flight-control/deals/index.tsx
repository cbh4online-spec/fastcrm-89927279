import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const RFCDealsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/RFCDealsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="finance.manage"><RFCDealsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue-flight-control/deals/")({
  component: RouteComponent,
});
