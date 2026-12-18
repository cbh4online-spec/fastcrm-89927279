import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy } from "react";

const DeliveryProjectsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/DeliveryProjectsPage")));

function RouteComponent() {
  return (
    <DashboardLayout><DeliveryProjectsPage /></DashboardLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/delivery/projects/")({
  component: RouteComponent,
});
