import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy } from "react";

const RetainerDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/RetainerDetailPage")));

function RouteComponent() {
  return (
    <DashboardLayout><RetainerDetailPage /></DashboardLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/retainers/$id/")({
  component: RouteComponent,
});
