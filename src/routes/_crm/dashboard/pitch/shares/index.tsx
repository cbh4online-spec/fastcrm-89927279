import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PitchSharesPage = lazy(() => import("@/pages/dashboard/PitchSharesPage"));

function RouteComponent() {
  return (
    <PitchSharesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pitch/shares/")({
  component: RouteComponent,
});
