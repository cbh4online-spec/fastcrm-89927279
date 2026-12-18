import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OpportunitiesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OpportunitiesPage")));

function RouteComponent() {
  return (
    <OpportunitiesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/opportunities/")({
  component: RouteComponent,
});
