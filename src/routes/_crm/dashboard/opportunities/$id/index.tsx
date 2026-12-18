import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OpportunityDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OpportunityDetail")));

function RouteComponent() {
  return (
    <OpportunityDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/opportunities/$id/")({
  component: RouteComponent,
});
