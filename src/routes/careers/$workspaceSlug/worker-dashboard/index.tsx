import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WorkerDashboardPage = lazy(() => import("@/pages/public/WorkerDashboardPage"));

function RouteComponent() {
  return (
    <WorkerDashboardPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/worker-dashboard/")({
  component: RouteComponent,
});
