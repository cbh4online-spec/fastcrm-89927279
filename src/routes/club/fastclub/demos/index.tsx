import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const DemosPage = lazy(() => import("@/pages/fastclub/DemosPage"));

function RouteComponent() {
  return (
    <DemosPage />
  );
}

export const Route = createFileRoute("/club/fastclub/demos/")({
  component: RouteComponent,
});
