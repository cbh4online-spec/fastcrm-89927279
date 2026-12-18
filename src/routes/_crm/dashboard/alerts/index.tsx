import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AlertsPage = lazy(() => import("@/pages/AlertsPage"));

function RouteComponent() {
  return (
    <AlertsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/alerts/")({
  component: RouteComponent,
});
