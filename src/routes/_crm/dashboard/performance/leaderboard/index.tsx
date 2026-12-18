import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PerformanceLeaderboardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/performance/PerformanceLeaderboardPage")));

function RouteComponent() {
  return (
    <PerformanceLeaderboardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/leaderboard/")({
  component: RouteComponent,
});
