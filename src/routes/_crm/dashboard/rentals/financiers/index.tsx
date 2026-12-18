import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FinanciersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/modules/rentals/pages/FinanciersPage")));

function RouteComponent() {
  return (
    <FinanciersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/rentals/financiers/")({
  component: RouteComponent,
});
