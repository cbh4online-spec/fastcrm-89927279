import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GscDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/seo/GscDashboardPage")));

function RouteComponent() {
  return (
    <GscDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/seo/search-console/")({
  component: RouteComponent,
});
