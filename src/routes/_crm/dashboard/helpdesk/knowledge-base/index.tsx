import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HelpdeskKnowledgeBase = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/helpdesk/HelpdeskKnowledgeBase")));

function RouteComponent() {
  return (
    <HelpdeskKnowledgeBase />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/knowledge-base/")({
  component: RouteComponent,
});
