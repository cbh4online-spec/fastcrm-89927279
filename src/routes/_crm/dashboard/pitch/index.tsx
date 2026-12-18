import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PitchPage = lazy(() => import("@/pages/dashboard/PitchPage"));

function RouteComponent() {
  return (
    <PitchPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pitch/")({
  component: RouteComponent,
});
