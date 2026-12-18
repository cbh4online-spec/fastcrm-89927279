import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ConversationalEngine = lazy(() => import("@/pages/ConversationalEngine"));

function RouteComponent() {
  return (
    <ConversationalEngine />
  );
}

export const Route = createFileRoute("/_crm/dashboard/conversational-engine/")({
  component: RouteComponent,
});
