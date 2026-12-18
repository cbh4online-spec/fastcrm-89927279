import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SchedulingPage = lazy(() => import("@/pages/SchedulingPage"));

function RouteComponent() {
  return (
    <SchedulingPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/scheduling/")({
  component: RouteComponent,
});
