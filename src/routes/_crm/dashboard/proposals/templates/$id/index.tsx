import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProposalTemplateBuilderPage = lazy(() => import("@/pages/ProposalTemplateBuilderPage"));

function RouteComponent() {
  return (
    <ProposalTemplateBuilderPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/proposals/templates/$id/")({
  component: RouteComponent,
});
