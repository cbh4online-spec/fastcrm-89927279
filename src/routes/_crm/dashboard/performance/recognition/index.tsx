import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PerformanceRecognitionPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/performance/PerformanceRecognitionPage")));

function RouteComponent() {
  return (
    <PerformanceRecognitionPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/recognition/")({
  component: RouteComponent,
});
