import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetaConnectionsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/meta/MetaConnectionsPageRoute")));

function RouteComponent() {
  return (
    <MetaConnectionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/connections/")({
  component: RouteComponent,
});
