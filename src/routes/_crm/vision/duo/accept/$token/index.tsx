import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const VisionDuoAcceptPage = lazy(() => import("@/pages/VisionDuoAcceptPage"));

function RouteComponent() {
  return (
    <VisionDuoAcceptPage />
  );
}

export const Route = createFileRoute("/_crm/vision/duo/accept/$token/")({
  component: RouteComponent,
});
