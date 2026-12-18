import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PerformanceChallengesPage = lazy(() => import("@/pages/performance/PerformanceChallengesPage"));

function RouteComponent() {
  return (
    <PerformanceChallengesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/challenges/")({
  component: RouteComponent,
});
