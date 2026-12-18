import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const LeadResponsePage = lazy(() => import("@/pages/dashboard/LeadResponsePage"));

function RouteComponent() {
  return (
    <LeadResponsePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/leads/resposta/")({
  component: RouteComponent,
});
