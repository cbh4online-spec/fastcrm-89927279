import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIAgentJobDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIAgentJobDetailPage")));

function RouteComponent() {
  return (
    <AIAgentJobDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-agents/$id/")({
  component: RouteComponent,
});
