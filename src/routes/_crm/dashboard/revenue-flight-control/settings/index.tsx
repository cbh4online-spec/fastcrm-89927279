import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const RFCSettingsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/RFCSettingsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="finance.manage"><RFCSettingsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue-flight-control/settings/")({
  component: RouteComponent,
});
