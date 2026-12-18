import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientInvitePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientInvitePage")));

function RouteComponent() {
  return (
    <ClientInvitePage />
  );
}

export const Route = createFileRoute("/client/invite/$token/")({
  component: RouteComponent,
});
