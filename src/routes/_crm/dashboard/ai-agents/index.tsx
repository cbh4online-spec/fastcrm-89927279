import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIAgentsPage = lazy(() => import("@/pages/AIAgentsPage"));

function RouteComponent() {
  return (
    <AIAgentsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-agents/")({
  component: RouteComponent,
});
