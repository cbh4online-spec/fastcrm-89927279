import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ClientResetPasswordPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/client/ClientResetPasswordPage")));

function RouteComponent() {
  return (
    <ClientResetPasswordPage />
  );
}

export const Route = createFileRoute("/client/reset-password/")({
  component: RouteComponent,
});
