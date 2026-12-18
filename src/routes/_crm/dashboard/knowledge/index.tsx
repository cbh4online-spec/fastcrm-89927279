import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const KnowledgeBase = lazy(() => import("@/pages/KnowledgeBase"));

function RouteComponent() {
  return (
    <KnowledgeBase />
  );
}

export const Route = createFileRoute("/_crm/dashboard/knowledge/")({
  component: RouteComponent,
});
