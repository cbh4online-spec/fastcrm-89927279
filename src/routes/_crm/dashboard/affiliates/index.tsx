import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AffiliateDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AffiliateDashboardPage")));

function RouteComponent() {
  return (
    <AffiliateDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/affiliates/")({
  component: RouteComponent,
});
