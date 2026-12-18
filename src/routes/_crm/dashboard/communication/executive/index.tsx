import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ExecutiveCommandDashboard = lazy(() => import("@/pages/ExecutiveCommandDashboard"));

function RouteComponent() {
  return (
    <ExecutiveCommandDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/communication/executive/")({
  component: RouteComponent,
});
