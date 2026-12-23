import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIAgentExecutionsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIAgentExecutionsPage")));

function RouteComponent() {
  return (
    <AIAgentExecutionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-agents/executions/")({
  component: RouteComponent,
});
