import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CompetitorTrackerPage = lazy(() => import("@/pages/CompetitorTrackerPage"));

function RouteComponent() {
  return (
    <CompetitorTrackerPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/competitors/")({
  component: RouteComponent,
});
