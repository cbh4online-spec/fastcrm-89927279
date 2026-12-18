import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const HelpdeskKnowledgeBase = lazy(() => import("@/pages/dashboard/helpdesk/HelpdeskKnowledgeBase"));

function RouteComponent() {
  return (
    <HelpdeskKnowledgeBase />
  );
}

export const Route = createFileRoute("/_crm/dashboard/helpdesk/knowledge-base/")({
  component: RouteComponent,
});
