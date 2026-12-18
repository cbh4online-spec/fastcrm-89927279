import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GscDashboardPage = lazy(() => import("@/pages/seo/GscDashboardPage"));

function RouteComponent() {
  return (
    <GscDashboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/seo/search-console/")({
  component: RouteComponent,
});
