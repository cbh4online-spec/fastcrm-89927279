import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WorkerRegisterPage = lazy(() => import("@/pages/public/WorkerRegisterPage"));

function RouteComponent() {
  return (
    <WorkerRegisterPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/register-worker/")({
  component: RouteComponent,
});
