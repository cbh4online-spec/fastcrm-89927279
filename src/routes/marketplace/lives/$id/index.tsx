import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const GlobalLiveViewer = lazy(() => import("@/pages/c2c/GlobalLiveViewer"));

function RouteComponent() {
  return (
    <GlobalLiveViewer />
  );
}

export const Route = createFileRoute("/marketplace/lives/$id/")({
  component: RouteComponent,
});
