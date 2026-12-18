import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy } from "react";

const RetainersPage = lazy(() => import("@/pages/RetainersPage"));

function RouteComponent() {
  return (
    <DashboardLayout><RetainersPage /></DashboardLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/retainers/")({
  component: RouteComponent,
});
