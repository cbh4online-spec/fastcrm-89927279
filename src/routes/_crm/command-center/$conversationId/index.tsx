import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CommandCenterV2Page = lazy(() => import("@/pages/CommandCenterV2Page"));

function RouteComponent() {
  return (
    <CommandCenterV2Page />
  );
}

export const Route = createFileRoute("/_crm/command-center/$conversationId/")({
  component: RouteComponent,
});
