import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJDashboard = lazy(() => import("@/pages/student-journey/SJDashboard"));

function RouteComponent() {
  return (
    <SJLayout><SJDashboard /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/")({
  component: RouteComponent,
});
