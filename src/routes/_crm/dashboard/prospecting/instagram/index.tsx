import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProspectingInstagramExtractor = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProspectingInstagramExtractor")));

function RouteComponent() {
  return (
    <ProspectingInstagramExtractor />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/instagram/")({
  component: RouteComponent,
});
