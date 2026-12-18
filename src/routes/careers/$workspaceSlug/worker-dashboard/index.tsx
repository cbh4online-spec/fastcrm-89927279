import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WorkerDashboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/WorkerDashboardPage")));

function RouteComponent() {
  return (
    <WorkerDashboardPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/worker-dashboard/")({
  component: RouteComponent,
});
