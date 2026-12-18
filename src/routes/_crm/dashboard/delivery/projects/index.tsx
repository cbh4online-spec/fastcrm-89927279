import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy } from "react";

const DeliveryProjectsPage = lazy(() => import("@/pages/DeliveryProjectsPage"));

function RouteComponent() {
  return (
    <DashboardLayout><DeliveryProjectsPage /></DashboardLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/delivery/projects/")({
  component: RouteComponent,
});
