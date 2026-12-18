import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AcceptWorkspaceInvite = lazy(() => import("@/pages/AcceptWorkspaceInvite"));

function RouteComponent() {
  return (
    <AcceptWorkspaceInvite />
  );
}

export const Route = createFileRoute("/_crm/invite/$token/")({
  component: RouteComponent,
});
