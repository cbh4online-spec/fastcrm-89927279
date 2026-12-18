import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIEmployeeDetailPage = lazy(() => import("@/pages/AIEmployeeDetailPage"));

function RouteComponent() {
  return (
    <AIEmployeeDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-employees/$botId/analytics/")({
  component: RouteComponent,
});
