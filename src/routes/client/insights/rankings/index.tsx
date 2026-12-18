import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientRankingsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientRankingsPage")));

function RouteComponent() {
  return (
    <ClientRankingsPage />
  );
}

export const Route = createFileRoute("/client/insights/rankings/")({
  component: RouteComponent,
});
