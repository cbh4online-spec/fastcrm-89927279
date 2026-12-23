import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetaHealthPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/meta/MetaHealthPage")));

function RouteComponent() {
  return (
    <MetaHealthPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/health/")({
  component: RouteComponent,
});
