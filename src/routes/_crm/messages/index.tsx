import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MessagesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/MessagesPage")));

function RouteComponent() {
  return (
    <MessagesPage />
  );
}

export const Route = createFileRoute("/_crm/messages/")({
  component: RouteComponent,
});
