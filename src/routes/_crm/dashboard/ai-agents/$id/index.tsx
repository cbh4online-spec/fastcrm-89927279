import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIAgentJobDetailPage = lazy(() => import("@/pages/AIAgentJobDetailPage"));

function RouteComponent() {
  return (
    <AIAgentJobDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-agents/$id/")({
  component: RouteComponent,
});
