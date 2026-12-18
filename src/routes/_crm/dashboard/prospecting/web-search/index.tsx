import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WebSearchProspecting = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WebSearchProspecting")));

function RouteComponent() {
  return (
    <WebSearchProspecting />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/web-search/")({
  component: RouteComponent,
});
