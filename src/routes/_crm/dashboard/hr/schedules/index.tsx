import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRSchedulesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/HRSchedulesPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRSchedulesPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/schedules/")({
  component: RouteComponent,
});
