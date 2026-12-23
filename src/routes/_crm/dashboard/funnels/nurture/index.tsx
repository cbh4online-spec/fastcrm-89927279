import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const NurtureDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/NurtureDashboardPage")));

function RouteComponent() {
  return (
    <NurtureDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/funnels/nurture/")({
  component: RouteComponent,
});
