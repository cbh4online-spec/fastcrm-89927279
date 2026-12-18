import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreBusinessPage = lazy(() => import("@/pages/store/StoreBusinessPage"));

function RouteComponent() {
  return (
    <StoreBusinessPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/empresas/")({
  component: RouteComponent,
});
