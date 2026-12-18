import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const VisionPage = lazy(() => import("@/pages/VisionPage"));

function RouteComponent() {
  return (
    <VisionPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/vision/")({
  component: RouteComponent,
});
