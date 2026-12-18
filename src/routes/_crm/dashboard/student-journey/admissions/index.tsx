import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJAdmissions = lazy(() => import("@/pages/student-journey/SJAdmissions"));

function RouteComponent() {
  return (
    <SJLayout><SJAdmissions /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/admissions/")({
  component: RouteComponent,
});
