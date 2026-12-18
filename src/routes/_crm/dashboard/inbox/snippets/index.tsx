import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const InboxSnippets = lazy(() => import("@/pages/InboxSnippets"));

function RouteComponent() {
  return (
    <InboxSnippets />
  );
}

export const Route = createFileRoute("/_crm/dashboard/inbox/snippets/")({
  component: RouteComponent,
});
