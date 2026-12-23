import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { CapabilityGuard } from "@/components/guards/CapabilityGuard";
import { lazy } from "react";

const InterviewsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/hr/recruitment/InterviewsPage")));

function RouteComponent() {
  return (
    <CapabilityGuard need="hr.access"><InterviewsPage /></CapabilityGuard>
  );
}

export const Route = createFileRoute("/_crm/dashboard/hr/recruitment/interviews/")({
  component: RouteComponent,
});
