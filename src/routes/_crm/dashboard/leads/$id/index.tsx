import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const LeadDetail = lazy(() => import("@/pages/LeadDetail"));

function RouteComponent() {
  return (
    <LeadDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/leads/$id/")({
  component: RouteComponent,
});
