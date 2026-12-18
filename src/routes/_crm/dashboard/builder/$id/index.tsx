import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BuilderAssetEditorPage = lazy(() => import("@/pages/builder/BuilderAssetEditorPage"));

function RouteComponent() {
  return (
    <BuilderAssetEditorPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/builder/$id/")({
  component: RouteComponent,
});
