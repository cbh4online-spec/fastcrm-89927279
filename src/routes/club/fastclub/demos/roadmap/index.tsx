import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RoadmapFCPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/demos/RoadmapPage")));

function RouteComponent() {
  return (
    <RoadmapFCPage />
  );
}

export const Route = createFileRoute("/club/fastclub/demos/roadmap/")({
  component: RouteComponent,
});
