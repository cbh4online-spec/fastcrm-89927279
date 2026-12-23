import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientSetPasswordPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientSetPasswordPage")));

function RouteComponent() {
  return (
    <ClientSetPasswordPage />
  );
}

export const Route = createFileRoute("/client/set-password/")({
  component: RouteComponent,
});
