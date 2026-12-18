import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AgentOperationsPage = lazy(() => import("@/pages/AgentOperationsPage"));

function RouteComponent() {
  return (
    <AgentOperationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/agent-ops/")({
  component: RouteComponent,
});
