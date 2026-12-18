import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreDigitalAssetsPage = lazy(() => import("@/pages/store/StoreDigitalAssetsPage"));

function RouteComponent() {
  return (
    <StoreDigitalAssetsPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/downloads/")({
  component: RouteComponent,
});
