import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PitchComparePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/PitchComparePage")));

function RouteComponent() {
  return (
    <PitchComparePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/pitch/compare/")({
  component: RouteComponent,
});
