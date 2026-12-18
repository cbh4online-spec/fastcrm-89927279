import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WorkspacePlanPage = lazy(() => import("@/pages/WorkspacePlanPage"));

function RouteComponent() {
  return (
    <WorkspacePlanPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/workspace-plan/")({
  component: RouteComponent,
});
