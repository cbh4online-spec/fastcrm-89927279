import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OpportunitiesPage = lazy(() => import("@/pages/OpportunitiesPage"));

function RouteComponent() {
  return (
    <OpportunitiesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/opportunities/")({
  component: RouteComponent,
});
