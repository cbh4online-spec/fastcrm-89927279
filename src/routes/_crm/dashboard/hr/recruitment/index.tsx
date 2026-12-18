import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

// Recruitment pages
const RecruitmentDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/recruitment/RecruitmentDashboardPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><RecruitmentDashboardPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/recruitment/")({
  component: RouteComponent,
});
