import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ClientRankingsPage = lazy(() => import("@/pages/client/ClientRankingsPage"));

function RouteComponent() {
  return (
    <ClientRankingsPage />
  );
}

export const Route = createFileRoute("/client/insights/rankings/")({
  component: RouteComponent,
});
