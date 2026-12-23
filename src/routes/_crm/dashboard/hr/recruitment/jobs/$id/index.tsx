import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const JobOpeningDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/recruitment/JobOpeningDetailPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><JobOpeningDetailPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/recruitment/jobs/$id/")({
  component: RouteComponent,
});
