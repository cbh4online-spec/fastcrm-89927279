import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const TasksPage = lazy(() => import("@/pages/TasksPage"));

function RouteComponent() {
  return (
    <TasksPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/tasks/")({
  component: RouteComponent,
});
