import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJCohorts = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/student-journey/SJCohorts")));

function RouteComponent() {
  return (
    <SJLayout><SJCohorts /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/cohorts/")({
  component: RouteComponent,
});
