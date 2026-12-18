import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WorkspaceOpsPage = lazy(() => import("@/pages/WorkspaceOpsPage"));

function RouteComponent() {
  return (
    <WorkspaceOpsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/workspace-ops/")({
  component: RouteComponent,
});
