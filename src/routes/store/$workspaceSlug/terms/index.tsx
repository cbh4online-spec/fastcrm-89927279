import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreTermsPage = lazy(() => import("@/pages/store/StoreTermsPage"));

function RouteComponent() {
  return (
    <StoreTermsPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/terms/")({
  component: RouteComponent,
});
