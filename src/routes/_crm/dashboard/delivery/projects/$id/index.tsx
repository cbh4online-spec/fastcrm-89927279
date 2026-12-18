import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy } from "react";

const DeliveryProjectDetailPage = lazy(() => import("@/pages/DeliveryProjectDetailPage"));

function RouteComponent() {
  return (
    <DashboardLayout><DeliveryProjectDetailPage /></DashboardLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/delivery/projects/$id/")({
  component: RouteComponent,
});
