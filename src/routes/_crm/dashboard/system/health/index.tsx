import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SystemHealthPage = lazy(() => import("@/pages/SystemHealthPage"));

function RouteComponent() {
  return (
    <SystemHealthPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/health/")({
  component: RouteComponent,
});
