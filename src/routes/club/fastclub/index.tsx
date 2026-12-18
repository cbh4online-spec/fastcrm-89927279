import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FastClubPage = lazy(() => import("@/pages/community/FastClubPage"));

function RouteComponent() {
  return (
    <FastClubPage />
  );
}

export const Route = createFileRoute("/club/fastclub/")({
  component: RouteComponent,
});
