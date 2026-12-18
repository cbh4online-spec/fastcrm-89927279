import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AgentOperationsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AgentOperationsPage")));

function RouteComponent() {
  return (
    <AgentOperationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/agent-ops/")({
  component: RouteComponent,
});
