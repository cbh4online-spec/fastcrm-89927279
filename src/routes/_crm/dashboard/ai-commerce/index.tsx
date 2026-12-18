import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AICommercePage = lazy(() => import("@/pages/AICommercePage"));

function RouteComponent() {
  return (
    <AICommercePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-commerce/")({
  component: RouteComponent,
});
