import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OpportunityDetail = lazy(() => import("@/pages/OpportunityDetail"));

function RouteComponent() {
  return (
    <OpportunityDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/opportunities/$id/")({
  component: RouteComponent,
});
