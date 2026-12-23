import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WorkerRegisterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/public/WorkerRegisterPage")));

function RouteComponent() {
  return (
    <WorkerRegisterPage />
  );
}

export const Route = createFileRoute("/careers/$workspaceSlug/register-worker/")({
  component: RouteComponent,
});
