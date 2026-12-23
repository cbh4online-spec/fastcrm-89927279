import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetaLeadsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/meta/MetaLeadsPage")));

function RouteComponent() {
  return (
    <MetaLeadsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/leads/")({
  component: RouteComponent,
});
