import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientTeamPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientTeamPage")));

function RouteComponent() {
  return (
    <ClientTeamPage />
  );
}

export const Route = createFileRoute("/client/team/")({
  component: RouteComponent,
});
