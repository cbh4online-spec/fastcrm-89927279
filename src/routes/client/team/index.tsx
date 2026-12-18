import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientTeamPage = lazy(() => import("@/pages/client/ClientTeamPage"));

function RouteComponent() {
  return (
    <ClientTeamPage />
  );
}

export const Route = createFileRoute("/client/team/")({
  component: RouteComponent,
});
