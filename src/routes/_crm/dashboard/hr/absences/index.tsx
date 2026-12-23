import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const HRAbsencesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/HRAbsencesPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><HRAbsencesPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/absences/")({
  component: RouteComponent,
});
