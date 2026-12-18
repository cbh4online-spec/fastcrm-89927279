import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIUsagePage = lazy(() => import("@/pages/AIUsagePage"));

function RouteComponent() {
  return (
    <AIUsagePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-usage/")({
  component: RouteComponent,
});
