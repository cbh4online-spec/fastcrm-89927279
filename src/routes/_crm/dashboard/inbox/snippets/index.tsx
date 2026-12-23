import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const InboxSnippets = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/InboxSnippets")));

function RouteComponent() {
  return (
    <InboxSnippets />
  );
}

export const Route = createFileRoute("/_crm/dashboard/inbox/snippets/")({
  component: RouteComponent,
});
