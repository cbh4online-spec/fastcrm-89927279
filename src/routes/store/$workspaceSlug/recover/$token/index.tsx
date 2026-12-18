import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreRecoverCartPage = lazy(() => import("@/pages/store/StoreRecoverCartPage"));

function RouteComponent() {
  return (
    <StoreRecoverCartPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/recover/$token/")({
  component: RouteComponent,
});
