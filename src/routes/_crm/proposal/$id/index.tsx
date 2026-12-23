import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProposalView = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProposalView")));

function RouteComponent() {
  return (
    <ProposalView />
  );
}

export const Route = createFileRoute("/_crm/proposal/$id/")({
  component: RouteComponent,
});
