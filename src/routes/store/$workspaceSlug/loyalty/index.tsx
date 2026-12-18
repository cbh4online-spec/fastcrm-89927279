import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreLoyaltyPage = lazy(() => import("@/pages/store/StoreLoyaltyPage"));

function RouteComponent() {
  return (
    <StoreLoyaltyPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/loyalty/")({
  component: RouteComponent,
});
