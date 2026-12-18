import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PerformanceChallengesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/performance/PerformanceChallengesPage")));

function RouteComponent() {
  return (
    <PerformanceChallengesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/challenges/")({
  component: RouteComponent,
});
