import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreCancelPage = lazy(() => import("@/pages/store/StoreCancelPage"));

function RouteComponent() {
  return (
    <StoreCancelPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/cancel/")({
  component: RouteComponent,
});
