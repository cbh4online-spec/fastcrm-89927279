import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIAgentsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIAgentsPage")));

function RouteComponent() {
  return (
    <AIAgentsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-agents/")({
  component: RouteComponent,
});
