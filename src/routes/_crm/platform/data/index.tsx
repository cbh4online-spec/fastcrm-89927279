import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const VisualDataModelPage = lazy(() => import("@/pages/VisualDataModelPage"));

function RouteComponent() {
  return (
    <VisualDataModelPage />
  );
}

export const Route = createFileRoute("/_crm/platform/data/")({
  component: RouteComponent,
});
