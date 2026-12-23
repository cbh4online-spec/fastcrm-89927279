import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PlanManagementPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PlanManagementPage")));

function RouteComponent() {
  return (
    <PlanManagementPage />
  );
}

export const Route = createFileRoute("/_crm/admin/plan-management/")({
  component: RouteComponent,
});
