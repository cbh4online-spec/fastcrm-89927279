import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AdsResultsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/AdsResultsPage")));

function RouteComponent() {
  return (
    <AdsResultsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/leads/anuncios/")({
  component: RouteComponent,
});
