import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WorkspaceTagsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WorkspaceTagsPage")));

function RouteComponent() {
  return (
    <WorkspaceTagsPage />
  );
}

export const Route = createFileRoute("/_crm/settings/tags/")({
  component: RouteComponent,
});
