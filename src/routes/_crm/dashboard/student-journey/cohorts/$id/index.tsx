import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJCohortDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/student-journey/SJCohortDetail")));

function RouteComponent() {
  return (
    <SJLayout><SJCohortDetail /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/cohorts/$id/")({
  component: RouteComponent,
});
