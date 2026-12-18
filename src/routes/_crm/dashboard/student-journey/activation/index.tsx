import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJActivationDashboard = lazy(() => import("@/pages/student-journey/SJActivationDashboard"));

function RouteComponent() {
  return (
    <SJLayout><SJActivationDashboard /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/activation/")({
  component: RouteComponent,
});
