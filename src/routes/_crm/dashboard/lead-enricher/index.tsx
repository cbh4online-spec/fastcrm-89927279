import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const LeadEnricher = lazy(() => import("@/pages/LeadEnricher"));

function RouteComponent() {
  return (
    <LeadEnricher />
  );
}

export const Route = createFileRoute("/_crm/dashboard/lead-enricher/")({
  component: RouteComponent,
});
