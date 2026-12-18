import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy } from "react";

const RetainerDetailPage = lazy(() => import("@/pages/RetainerDetailPage"));

function RouteComponent() {
  return (
    <DashboardLayout><RetainerDetailPage /></DashboardLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/retainers/$id/")({
  component: RouteComponent,
});
