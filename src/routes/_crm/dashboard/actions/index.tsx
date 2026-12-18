import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ActionExecutionsPage = lazy(() => import("@/pages/ActionExecutionsPage"));

function RouteComponent() {
  return (
    <ActionExecutionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/actions/")({
  component: RouteComponent,
});
