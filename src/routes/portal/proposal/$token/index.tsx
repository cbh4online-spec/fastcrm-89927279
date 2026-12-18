import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicProposalPortalPage = lazy(() => import("@/pages/PublicProposalPortalPage"));

function RouteComponent() {
  return (
    <PublicProposalPortalPage />
  );
}

export const Route = createFileRoute("/portal/proposal/$token/")({
  component: RouteComponent,
});
