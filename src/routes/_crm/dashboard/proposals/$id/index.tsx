import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProposalDetail = lazy(() => import("@/pages/ProposalDetail"));

function RouteComponent() {
  return (
    <ProposalDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/proposals/$id/")({
  component: RouteComponent,
});
