import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MessagesPage = lazy(() => import("@/pages/MessagesPage"));

function RouteComponent() {
  return (
    <MessagesPage />
  );
}

export const Route = createFileRoute("/_crm/messages/")({
  component: RouteComponent,
});
