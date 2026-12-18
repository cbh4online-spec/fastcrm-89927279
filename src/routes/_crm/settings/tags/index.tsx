import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WorkspaceTagsPage = lazy(() => import("@/pages/WorkspaceTagsPage"));

function RouteComponent() {
  return (
    <WorkspaceTagsPage />
  );
}

export const Route = createFileRoute("/_crm/settings/tags/")({
  component: RouteComponent,
});
