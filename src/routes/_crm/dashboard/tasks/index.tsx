import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const TasksPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/TasksPage")));

function RouteComponent() {
  return (
    <TasksPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tasks/")({
  component: RouteComponent,
});
