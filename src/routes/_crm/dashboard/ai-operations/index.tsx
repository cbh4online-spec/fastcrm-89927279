import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIOperationsCenterPage = lazy(() => import("@/pages/AIOperationsCenterPage"));

function RouteComponent() {
  return (
    <AIOperationsCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-operations/")({
  component: RouteComponent,
});
