import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HotSeatsPage = lazy(() => import("@/pages/fastclub/HotSeatsPage"));

function RouteComponent() {
  return (
    <HotSeatsPage />
  );
}

export const Route = createFileRoute("/club/fastclub/hot-seats/")({
  component: RouteComponent,
});
