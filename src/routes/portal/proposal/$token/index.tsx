import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicProposalPortalPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicProposalPortalPage")));

function RouteComponent() {
  return (
    <PublicProposalPortalPage />
  );
}

export const Route = createFileRoute("/portal/proposal/$token/")({
  component: RouteComponent,
});
