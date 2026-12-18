import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PortalDashboardPage = lazy(() => import("@/pages/public/PortalDashboardPage"));

function RouteComponent() {
  return (
    <PortalDashboardPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/dashboard/")({
  component: RouteComponent,
});
