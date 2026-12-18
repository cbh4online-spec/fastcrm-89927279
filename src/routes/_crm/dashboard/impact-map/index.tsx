import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ImpactMapPage = lazy(() => import("@/pages/ImpactMapPage"));

function RouteComponent() {
  return (
    <ImpactMapPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/impact-map/")({
  component: RouteComponent,
});
