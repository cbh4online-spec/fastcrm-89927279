import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientAssistantPage = lazy(() => import("@/pages/client/ClientAssistantPage"));

function RouteComponent() {
  return (
    <ClientAssistantPage />
  );
}

export const Route = createFileRoute("/client/assistant/")({
  component: RouteComponent,
});
