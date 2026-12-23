import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientSupportPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientSupportPage")));

function RouteComponent() {
  return (
    <ClientSupportPage />
  );
}

export const Route = createFileRoute("/client/support/")({
  component: RouteComponent,
});
