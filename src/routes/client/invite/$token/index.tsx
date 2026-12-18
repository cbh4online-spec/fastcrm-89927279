import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientInvitePage = lazy(() => import("@/pages/client/ClientInvitePage"));

function RouteComponent() {
  return (
    <ClientInvitePage />
  );
}

export const Route = createFileRoute("/client/invite/$token/")({
  component: RouteComponent,
});
