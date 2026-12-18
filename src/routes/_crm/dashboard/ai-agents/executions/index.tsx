import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIAgentExecutionsPage = lazy(() => import("@/pages/AIAgentExecutionsPage"));

function RouteComponent() {
  return (
    <AIAgentExecutionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-agents/executions/")({
  component: RouteComponent,
});
