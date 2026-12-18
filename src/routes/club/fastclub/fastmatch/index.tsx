import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FastMatchPage = lazy(() => import("@/pages/fastclub/FastMatchPage"));

function RouteComponent() {
  return (
    <FastMatchPage />
  );
}

export const Route = createFileRoute("/club/fastclub/fastmatch/")({
  component: RouteComponent,
});
