import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PerformanceRecognitionPage = lazy(() => import("@/pages/performance/PerformanceRecognitionPage"));

function RouteComponent() {
  return (
    <PerformanceRecognitionPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/performance/recognition/")({
  component: RouteComponent,
});
