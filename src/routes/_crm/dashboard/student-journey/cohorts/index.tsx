import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJCohorts = lazy(() => import("@/pages/student-journey/SJCohorts"));

function RouteComponent() {
  return (
    <SJLayout><SJCohorts /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/cohorts/")({
  component: RouteComponent,
});
