import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ConversationalEngine = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ConversationalEngine")));

function RouteComponent() {
  return (
    <ConversationalEngine />
  );
}

export const Route = createFileRoute("/_crm/dashboard/conversational-engine/")({
  component: RouteComponent,
});
