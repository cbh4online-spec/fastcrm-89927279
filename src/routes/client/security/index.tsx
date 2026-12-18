import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientSecurityPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientSecurityPage")));

function RouteComponent() {
  return (
    <ClientSecurityPage />
  );
}

export const Route = createFileRoute("/client/security/")({
  component: RouteComponent,
});
