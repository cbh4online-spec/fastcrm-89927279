import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreSuccessPage = lazy(() => import("@/pages/store/StoreSuccessPage"));

function RouteComponent() {
  return (
    <StoreSuccessPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/success/")({
  component: RouteComponent,
});
