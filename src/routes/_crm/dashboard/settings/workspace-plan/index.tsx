import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WorkspacePlanPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WorkspacePlanPage")));

function RouteComponent() {
  return (
    <WorkspacePlanPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/workspace-plan/")({
  component: RouteComponent,
});
