import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProposalView = lazy(() => import("@/pages/ProposalView"));

function RouteComponent() {
  return (
    <ProposalView />
  );
}

export const Route = createFileRoute("/_crm/proposal/$id/")({
  component: RouteComponent,
});
