import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const RecruitmentAnalyticsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/recruitment/RecruitmentAnalyticsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><RecruitmentAnalyticsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/recruitment/analytics/")({
  component: RouteComponent,
});
