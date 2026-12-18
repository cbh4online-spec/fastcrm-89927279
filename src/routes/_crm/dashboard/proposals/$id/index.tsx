import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProposalDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProposalDetail")));

function RouteComponent() {
  return (
    <ProposalDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/proposals/$id/")({
  component: RouteComponent,
});
