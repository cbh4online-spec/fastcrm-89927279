import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CommandCenterV2Page = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CommandCenterV2Page")));

function RouteComponent() {
  return (
    <CommandCenterV2Page />
  );
}

export const Route = createFileRoute("/_crm/command-center/$conversationId/")({
  component: RouteComponent,
});
