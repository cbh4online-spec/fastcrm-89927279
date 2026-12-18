import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AcceptWorkspaceInvite = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AcceptWorkspaceInvite")));

function RouteComponent() {
  return (
    <AcceptWorkspaceInvite />
  );
}

export const Route = createFileRoute("/_crm/invite/$token/")({
  component: RouteComponent,
});
