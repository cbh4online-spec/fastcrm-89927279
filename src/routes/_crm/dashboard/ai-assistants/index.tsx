import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIAssistants = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIAssistants")));

function RouteComponent() {
  return (
    <AIAssistants />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-assistants/")({
  component: RouteComponent,
});
