import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PitchComparePage = lazy(() => import("@/pages/dashboard/PitchComparePage"));

function RouteComponent() {
  return (
    <PitchComparePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pitch/compare/")({
  component: RouteComponent,
});
