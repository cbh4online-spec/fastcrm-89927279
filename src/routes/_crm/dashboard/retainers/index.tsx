import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy } from "react";

const RetainersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/RetainersPage")));

function RouteComponent() {
  return (
    <DashboardLayout><RetainersPage /></DashboardLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/retainers/")({
  component: RouteComponent,
});
