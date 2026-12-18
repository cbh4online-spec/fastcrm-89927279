import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PerformanceLeaderboardPage = lazy(() => import("@/pages/performance/PerformanceLeaderboardPage"));

function RouteComponent() {
  return (
    <PerformanceLeaderboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/leaderboard/")({
  component: RouteComponent,
});
