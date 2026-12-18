import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StorePage = lazy(() => import("@/pages/store/StorePage"));

function RouteComponent() {
  return (
    <StorePage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/")({
  component: RouteComponent,
});
