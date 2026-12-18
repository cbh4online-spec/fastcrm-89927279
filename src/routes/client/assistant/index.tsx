import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientAssistantPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientAssistantPage")));

function RouteComponent() {
  return (
    <ClientAssistantPage />
  );
}

export const Route = createFileRoute("/client/assistant/")({
  component: RouteComponent,
});
