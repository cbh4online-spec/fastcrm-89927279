import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetaOverviewPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/meta/MetaOverviewPage")));

function RouteComponent() {
  return (
    <MetaOverviewPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/")({
  component: RouteComponent,
});
