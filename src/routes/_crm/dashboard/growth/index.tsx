import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GrowthIntelligencePage = lazy(() => import("@/pages/growth/GrowthIntelligencePage"));

function RouteComponent() {
  return (
    <GrowthIntelligencePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/growth/")({
  component: RouteComponent,
});
