import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MyPlanPage = lazy(() => import("@/pages/MyPlanPage"));

function RouteComponent() {
  return (
    <MyPlanPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/plan/")({
  component: RouteComponent,
});
