import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WorkspaceOpsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WorkspaceOpsPage")));

function RouteComponent() {
  return (
    <WorkspaceOpsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/workspace-ops/")({
  component: RouteComponent,
});
