import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy } from "react";

const DeliveryProjectDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/DeliveryProjectDetailPage")));

function RouteComponent() {
  return (
    <DashboardLayout><DeliveryProjectDetailPage /></DashboardLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/delivery/projects/$id/")({
  component: RouteComponent,
});
