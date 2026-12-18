import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RoadmapFCPage = lazy(() => import("@/pages/fastclub/demos/RoadmapPage"));

function RouteComponent() {
  return (
    <RoadmapFCPage />
  );
}

export const Route = createFileRoute("/club/fastclub/demos/roadmap/")({
  component: RouteComponent,
});
