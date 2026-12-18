import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientLoginPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientLoginPage")));

function RouteComponent() {
  return (
    <ClientLoginPage />
  );
}

export const Route = createFileRoute("/client/login/")({
  component: RouteComponent,
});
