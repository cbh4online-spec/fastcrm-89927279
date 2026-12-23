import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PlansComparisonPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PlansComparisonPage")));

function RouteComponent() {
  return (
    <PlansComparisonPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/plans/")({
  component: RouteComponent,
});
