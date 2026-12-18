import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIAssistants = lazy(() => import("@/pages/AIAssistants"));

function RouteComponent() {
  return (
    <AIAssistants />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-assistants/")({
  component: RouteComponent,
});
