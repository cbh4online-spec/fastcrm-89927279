import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRKioskPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/HRKioskPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRKioskPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/kiosk/")({
  component: RouteComponent,
});
